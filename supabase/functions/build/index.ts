import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient, type SupabaseClient, type User } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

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
});

type BuildRequest = z.infer<typeof buildRequestSchema>;

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type AuthResult =
  | { success: false; response: Response }
  | { success: true; user: User; supabaseAdminClient: SupabaseClient };

async function authenticateRequest(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { success: false, response: respond(401, { error: "Missing or invalid authorization header" }) };
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error("Supabase environment variables are not configured");
    return { success: false, response: respond(500, { error: "Server configuration error" }) };
  }

  const accessToken = authHeader.replace("Bearer ", "").trim();
  if (!accessToken) {
    return { success: false, response: respond(401, { error: "Missing bearer token" }) };
  }

  const supabaseAdminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const {
    data: { user },
    error,
  } = await supabaseAdminClient.auth.getUser(accessToken);

  if (error || !user) {
    console.error("Authentication failed", error);
    return { success: false, response: respond(401, { error: "Unauthorized" }) };
  }

  return { success: true, user, supabaseAdminClient };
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
    return authResult.response;
  }

  const { user, supabaseAdminClient } = authResult;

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

    const { slug, subject, system_prompt_override, tenant_id, context = [] } = parsedRequest;

    const supabase = supabaseAdminClient;

    console.log(`Building report for slug: ${slug}, tenant: ${tenant_id || "global"}`);

    // Fetch active prompt (scope order: tenant > global)
    let promptQuery = supabase
      .from("prompt")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (tenant_id) {
      promptQuery = promptQuery.or(`scope.eq.tenant,scope.eq.global`);
    } else {
      promptQuery = promptQuery.eq("scope", "global");
    }

    const { data: prompts, error: promptError } = await promptQuery;

    if (promptError) throw promptError;
    if (!prompts || prompts.length === 0) {
      throw new Error("No active prompt found");
    }

    // Select tenant-scoped prompt if available, otherwise global
    const activePrompt = tenant_id 
      ? prompts.find(p => p.scope === "tenant" && p.tenant_id === tenant_id) || prompts.find(p => p.scope === "global")
      : prompts[0];

    if (!activePrompt) throw new Error("No suitable prompt found");

    // Apply placeholder substitutions
    let systemPrompt = system_prompt_override || activePrompt.content;
    const LOGIN_URL = Deno.env.get("LOGIN_URL") || "https://example.com/login";
    const HERO_IMAGE_URL = Deno.env.get("HERO_IMAGE_URL") || "https://placehold.co/600x400";

    systemPrompt = systemPrompt
      .replace(/\{\{LOGIN_URL\}\}/g, LOGIN_URL)
      .replace(/\{\{HERO_IMAGE_URL\}\}/g, HERO_IMAGE_URL);

    // Compute hash for caching
    const hashInput = `${activePrompt.sha256}:${subject}`;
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
          cached: true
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

    const c1Response = await fetch("https://api.thesys.dev/v1/embed/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${THESYS_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "c1/anthropic/claude-sonnet-4",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ]
      })
    });

    if (!c1Response.ok) {
      const errorText = await c1Response.text();
      console.error("C1 API error:", c1Response.status, errorText);
      throw new Error(`C1 API error: ${c1Response.status}`);
    }

    const c1Data = await c1Response.json();
    console.log("C1 API response received");

    // Upsert dashboard
    const { error: upsertError } = await supabase
      .from("dashboard")
      .upsert({
        slug,
        tenant_id,
        c1_response: c1Data,
        hash,
        prompt_version: activePrompt.version,
        prompt_sha256: activePrompt.sha256,
        updated_at: new Date().toISOString(),
        is_stale: false
      }, {
        onConflict: "slug"
      });

    if (upsertError) throw upsertError;

    // Track analytics
    await supabase.from("analytics_event").insert({
      tenant_id,
      user_id: user.id,
      event: "dashboard_built",
      report_slug: slug,
      meta: { prompt_version: activePrompt.version, context_count: context.length }
    });

    return new Response(
      JSON.stringify({
        slug,
        etag: hash,
        c1_response: c1Data,
        cached: false
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json", "ETag": hash }
      }
    );

  } catch (error) {
    console.error("Error in build function:", error);
    return respond(500, { error: error instanceof Error ? error.message : "Unknown error" });
  }
});
