import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BuildRequest {
  slug: string;
  subject: string;
  type?: string;
  system_prompt_override?: string;
  tenant_id?: string;
  comparison_weights?: Record<string, number>;
  sheet_override?: string;
  sentiment_options?: Record<string, unknown>;
  context?: Array<{
    id: string;
    title: string;
    source_url: string;
    captured_at: string;
    excerpt: string;
    tags: string[];
  }>;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const {
      slug,
      subject,
      type: requestType,
      system_prompt_override,
      tenant_id,
      comparison_weights,
      sheet_override,
      sentiment_options,
      context = []
    }: BuildRequest = await req.json();

    const promptType = requestType || "default";

    console.log(
      `Building report for slug: ${slug}, tenant: ${tenant_id || "global"}, type: ${promptType}`
    );

    const getPromptByScope = async (
      scope: "tenant" | "type" | "global",
      filters: Record<string, unknown> = {}
    ) => {
      let query = supabase
        .from("prompt")
        .select("*")
        .eq("is_active", true)
        .eq("scope", scope)
        .order("created_at", { ascending: false })
        .limit(1);

      for (const [key, value] of Object.entries(filters)) {
        if (value === undefined) continue;
        query = query.eq(key as never, value as never);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data?.[0] ?? null;
    };

    // Resolve prompts by priority: tenant -> tenant default -> type -> global (typed) -> global (fallback)
    let activePrompt = null;

    if (tenant_id) {
      activePrompt = await getPromptByScope("tenant", { tenant_id, type: promptType });

      if (!activePrompt) {
        activePrompt = await getPromptByScope("tenant", { tenant_id });
      }
    }

    if (!activePrompt) {
      activePrompt = await getPromptByScope("type", { type: promptType });
    }

    if (!activePrompt) {
      activePrompt = await getPromptByScope("global", { type: promptType });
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
      type: promptType,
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
        type: promptType,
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
        updated_at: new Date().toISOString()
      }, {
        onConflict: "slug"
      });

    if (upsertError) throw upsertError;

    // Track analytics
    await supabase.from("analytics_event").insert({
      tenant_id,
      event: "dashboard_built",
      report_slug: slug,
      meta: {
        prompt_version: activePrompt.version,
        prompt_type: promptType,
        context_count: context.length
      }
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
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      }
    );
  }
});
