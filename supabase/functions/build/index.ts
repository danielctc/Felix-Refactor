import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const contextItemSchema = z.object({
  id: z.string().min(1).max(128),
  title: z.string().min(1).max(512),
  source_url: z.string().url().max(2048),
  captured_at: z.string().min(1).max(64),
  excerpt: z.string().min(1).max(5000),
  tags: z.array(z.string().min(1).max(64)).max(32),
});

const buildRequestSchema = z.object({
  slug: z.string().min(1).max(128).regex(/^[a-zA-Z0-9-_]+$/),
  subject: z.string().min(1).max(512),
  system_prompt_override: z.string().min(1).max(16000).optional(),
  tenant_id: z.string().uuid().optional(),
  context: z.array(contextItemSchema).max(50).optional(),
  comparison_weights: z.record(z.unknown()).optional(),
  sheet_override: z.string().optional(),
  sentiment_options: z.record(z.unknown()).optional(),
  report_type: z.enum(["vendor", "technology", "practice", "comparison"]).optional(),
});

type BuildRequest = z.infer<typeof buildRequestSchema>;

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type AuthResult =
  | { success: true; user: { id: string; email?: string }; supabase: any }
  | { success: false; status: number; message: string };

async function authenticateRequest(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { success: false, status: 401, message: "Missing Authorization header" };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Missing Supabase environment variables");
    return { success: false, status: 500, message: "Server configuration error" };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("Auth error:", authError);
    return { success: false, status: 401, message: "Unauthorized" };
  }

  return { success: true, user, supabase };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond(405, { error: "Method not allowed" });
  }

  const authResult = await authenticateRequest(req);
  if (!authResult.success) {
    return respond(authResult.status, { error: authResult.message });
  }

  const { user, supabase } = authResult;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return respond(500, { error: "Server configuration error" });
  }

  const supabaseAdminClient = createClient(supabaseUrl, serviceRoleKey);

  try {
    let parsedRequest: BuildRequest;
    try {
      const body = await req.json();
      parsedRequest = buildRequestSchema.parse(body);
    } catch (parseError) {
      console.error("Invalid build payload", parseError);
      if (parseError instanceof z.ZodError) {
        return respond(400, { error: "Invalid request payload", details: parseError.errors });
      }

      return respond(400, { error: "Invalid JSON body" });
    }

    const {
      slug,
      subject,
      system_prompt_override,
      tenant_id,
      context = [],
      comparison_weights,
      sheet_override,
      sentiment_options,
      report_type
    } = parsedRequest;

    const normalizedReportType = report_type?.trim().toLowerCase() ?? null;
    const resolvedReportType = normalizedReportType && normalizedReportType.length > 0
      ? normalizedReportType
      : null;

    const supabase = supabaseAdminClient;

    const promptKey = "universal_report";
    const resolvedReportType = report_type ?? null;

    console.log(
      `Building report for slug: ${slug}, tenant: ${tenant_id || "global"}, report_type: ${resolvedReportType || "(none)"}`
    );

    type PromptCandidate = {
      scope: "tenant" | "type" | "global";
      tenant_id?: string;
      type?: string | null;
    };

    const promptCandidates: PromptCandidate[] = [];

    if (tenant_id && resolvedReportType) {
      promptCandidates.push({ scope: "tenant", tenant_id, type: resolvedReportType });
    }

    if (tenant_id) {
      promptCandidates.push({ scope: "tenant", tenant_id, type: null });
    }

    if (resolvedReportType) {
      promptCandidates.push({ scope: "type", type: resolvedReportType });
      promptCandidates.push({ scope: "global", type: resolvedReportType });
    }

    promptCandidates.push({ scope: "global", type: null });

    let activePrompt: { content: string; sha256: string; version: number } | null = null;

    for (const candidate of promptCandidates) {
      let query = supabase
        .from("prompt")
        .select("*")
        .eq("is_active", true)
        .eq("prompt_key", promptKey)
        .eq("scope", scope)
        .order("created_at", { ascending: false })
        .limit(1);

      for (const [key, value] of Object.entries(filters)) {
        if (value === undefined) continue;
        if (value === null) {
          query = query.is(key as never, null);
        } else {
          query = query.eq(key as never, value as never);
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      return data?.[0] ?? null;
    };

    // Resolve prompts by priority: tenant -> tenant default -> type -> global (typed) -> global (fallback)
    let activePrompt = null;

    if (tenant_id) {
      if (resolvedReportType) {
        activePrompt = await getPromptByScope("tenant", {
          tenant_id,
          type: resolvedReportType
        });
      }

      if (!activePrompt) {
        activePrompt = await getPromptByScope("tenant", { tenant_id });
      }
    }

    if (!activePrompt && resolvedReportType) {
      activePrompt = await getPromptByScope("type", { type: resolvedReportType });
    }

    if (!activePrompt && resolvedReportType) {
      activePrompt = await getPromptByScope("global", { type: resolvedReportType });
    }

    if (!activePrompt) {
      activePrompt = await getPromptByScope("global");
    }

    if (!activePrompt) throw new Error("No suitable prompt found");

    // Apply placeholder substitutions
    let systemPrompt = system_prompt_override || activePrompt.content;
    const LOGIN_URL = Deno.env.get("LOGIN_URL") || "https://example.com/login";
    const HERO_IMAGE_URL = Deno.env.get("HERO_IMAGE_URL") || "https://placehold.co/600x400";

    systemPrompt = systemPrompt
      .replace(/\{\{LOGIN_URL\}\}/g, LOGIN_URL)
      .replace(/\{\{HERO_IMAGE_URL\}\}/g, HERO_IMAGE_URL);

    // Compute hash for caching
    const hashInput = JSON.stringify({
      prompt_sha256: activePrompt.sha256,
      subject,
      type: resolvedReportType,
      context,
      comparison_weights,
      sheet_override,
      sentiment_options
    });
    const hashBuffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hashInput));
    const hash = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    // Check if cached dashboard exists
    const { data: existingDashboard } = await supabase
      .from("dashboard")
      .select("*")
      .eq("slug", slug)
      .eq("hash", hash)
      .maybeSingle();

    if (existingDashboard) {
      console.log(`Cache hit for slug: ${slug}`);
      
      // Track analytics
      await supabase.from("analytics_event").insert({
        tenant_id,
        user_id: user.id,
        event: "dashboard_viewed",
        report_slug: slug,
        meta: { cache_hit: true }
      });

      return new Response(
        JSON.stringify({
          slug,
          etag: hash,
          c1_response: existingDashboard.c1_response,
          cached: true,
          prompt_version: existingDashboard.prompt_version,
          prompt_sha256: existingDashboard.prompt_sha256
        }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json", "ETag": hash }
        }
      );
    }

    console.log(`Cache miss for slug: ${slug}, calling C1 API`);

    // Call C1 API
    const THESYS_API_KEY = Deno.env.get("THESYS_API_KEY");
    if (!THESYS_API_KEY) {
      throw new Error("THESYS_API_KEY not configured");
    }

    const userMessage = context.length > 0
      ? `Subject: ${subject}\n\nContext:\n${context.map(c => `[${c.id}] ${c.title}\n${c.excerpt}\nSource: ${c.source_url}\nTags: ${c.tags.join(", ")}`).join("\n\n")}`
      : `Subject: ${subject}`;

    const metadataSections: string[] = [];
    if (
      comparison_weights &&
      typeof comparison_weights === "object" &&
      Object.keys(comparison_weights).length > 0
    ) {
      metadataSections.push(
        `Comparison Weights:\n${Object.entries(comparison_weights)
          .map(([key, value]) => `- ${key}: ${value}`)
          .join("\n")}`
      );
    }
    if (sheet_override) {
      metadataSections.push(`Sheet Override: ${sheet_override}`);
    }
    if (
      sentiment_options &&
      typeof sentiment_options === "object" &&
      Object.keys(sentiment_options).length > 0
    ) {
      metadataSections.push(
        `Sentiment Options:\n${JSON.stringify(sentiment_options, null, 2)}`
      );
    }

    const extendedUserMessage =
      metadataSections.length > 0
        ? `${userMessage}\n\n${metadataSections.join("\n\n")}`
        : userMessage;

    const c1Payload = {
      model: "c1/gpt-5",
      input: {
        slug,
        tenant_id,
        type: resolvedReportType ?? "universal_report",
        subject,
        system_prompt: systemPrompt,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: extendedUserMessage }
        ],
        context,
        comparison_weights,
        sheet_override,
        sentiment_options
      }
    };

    const c1Response = await fetch("https://api.thesys.dev/v1/run", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${THESYS_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(c1Payload)
    });

    if (!c1Response.ok) {
      const errorText = await c1Response.text();
      console.error("C1 API error:", errorText);
      throw new Error(`C1 API request failed: ${c1Response.status} ${errorText}`);
    }

    const c1Data = await c1Response.json();
    console.log("C1 response received");

    // Upsert dashboard
    const { error: upsertError } = await supabase
      .from("dashboard")
      .upsert(
        {
          slug,
          hash,
          c1_response: c1Data,
          prompt_sha256: activePrompt.sha256,
          prompt_version: activePrompt.version,
          tenant_id,
          updated_at: new Date().toISOString()
        },
        { onConflict: "slug" }
      );

    if (upsertError) throw upsertError;

    // Track analytics
    await supabase.from("analytics_event").insert({
      tenant_id,
      user_id: user.id,
      event: "dashboard_built",
      report_slug: slug,
      meta: { cache_hit: false, prompt_version: activePrompt.version }
    });

    return new Response(
      JSON.stringify({
        slug,
        etag: hash,
        c1_response: c1Data,
        cached: false,
        prompt_version: activePrompt.version,
        prompt_sha256: activePrompt.sha256
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json", "ETag": hash }
      }
    );
  } catch (error) {
    console.error("Error in build function:", error);
    return respond(500, {
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
});
