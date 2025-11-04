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
  report_type: z.string().optional(),
  is_confidential: z.boolean().optional(),
  model: z.string().optional(),
});

type BuildRequest = z.infer<typeof buildRequestSchema>;

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type AuthResult =
  | { success: true; user: { id: string; email?: string } }
  | { success: false; status: number; message: string };

async function authenticateRequest(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { success: false, status: 401, message: "Missing Authorization header" };
  }

  // Extract JWT token from Authorization header
  const token = authHeader.replace("Bearer ", "");
  
  try {
    // Decode JWT to extract user info
    // Since verify_jwt = true in config, Supabase already validated the token
    const parts = token.split(".");
    if (parts.length !== 3) {
      return { success: false, status: 401, message: "Invalid token format" };
    }
    
    const payload = JSON.parse(atob(parts[1]));
    
    if (!payload.sub) {
      return { success: false, status: 401, message: "Invalid token payload" };
    }
    
    return { 
      success: true, 
      user: { 
        id: payload.sub,
        email: payload.email 
      }
    };
  } catch (error) {
    console.error("Token decode error:", error);
    return { success: false, status: 401, message: "Invalid token" };
  }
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

  const { user } = authResult;

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return respond(500, { error: "Server configuration error" });
  }

  const adminSupabase = createClient(supabaseUrl, serviceRoleKey);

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
      report_type,
      is_confidential = false,
      model
    } = parsedRequest;

    // Validate report_type if provided
    if (report_type) {
      const { data: validTypes, error: typesError } = await adminSupabase
        .from("report_types")
        .select("name")
        .eq("is_active", true);

      if (typesError) {
        console.error("Error fetching report types:", typesError);
        return respond(500, { error: "Failed to validate report type" });
      }

      const validTypeNames = validTypes?.map((t) => t.name) || [];
      if (!validTypeNames.includes(report_type)) {
        return respond(400, { 
          error: "Invalid report type", 
          valid_types: validTypeNames 
        });
      }
    }

    const normalizedReportType = report_type?.trim().toLowerCase() ?? null;
    const resolvedReportType = normalizedReportType && normalizedReportType.length > 0
      ? normalizedReportType
      : null;

    const promptKey = "universal_report";

    console.log(
      `Building report for slug: ${slug}, tenant: ${tenant_id || "global"}, report_type: ${resolvedReportType || "(none)"}`
    );

    type PromptScope = "tenant" | "type" | "global";
    type PromptFilters = { tenant_id?: string | null; type?: string | null };
    type PromptCandidate = { scope: PromptScope; filters: PromptFilters };

    const getPromptByScope = async (
      scope: PromptScope,
      filters: PromptFilters = {}
    ): Promise<{ content: string; sha256: string; version: number } | null> => {
      let query = adminSupabase
        .from("prompt")
        .select("content, sha256, version")
        .eq("is_active", true)
        .eq("prompt_key", promptKey)
        .eq("scope", scope)
        .order("created_at", { ascending: false })
        .limit(1);

      if (filters.tenant_id !== undefined) {
        query = filters.tenant_id === null
          ? query.is("tenant_id", null)
          : query.eq("tenant_id", filters.tenant_id);
      }

      if (filters.type !== undefined) {
        query = filters.type === null
          ? query.is("type", null)
          : query.eq("type", filters.type);
      }

      const { data, error } = await query;
      if (error) {
        throw error;
      }

      return data?.[0] ?? null;
    };

    const promptCandidates: PromptCandidate[] = [];

    if (tenant_id && resolvedReportType) {
      promptCandidates.push({
        scope: "tenant",
        filters: { tenant_id, type: resolvedReportType }
      });
    }

    if (tenant_id) {
      promptCandidates.push({ scope: "tenant", filters: { tenant_id, type: null } });
    }

    if (resolvedReportType) {
      promptCandidates.push({ scope: "global", filters: { type: resolvedReportType } });
    }

    promptCandidates.push({ scope: "global", filters: {} });

    let activePrompt: { content: string; sha256: string; version: number } | null = null;

    for (const candidate of promptCandidates) {
      const prompt = await getPromptByScope(candidate.scope, candidate.filters);
      if (prompt) {
        activePrompt = prompt;
        break;
      }
    }

    if (!activePrompt) {
      throw new Error("No suitable prompt found");
    }

    // Fetch design tokens for variable substitution
    const { data: designTokens } = await adminSupabase
      .from("design_tokens")
      .select("tokens")
      .eq("name", "default")
      .single();

    const tokens = designTokens?.tokens as any || {};
    const lightColors = tokens?.colors?.light || {};
    const typography = tokens?.typography || {};

    // Fetch chart requirements for this report type
    let chartRequirements = "";
    if (resolvedReportType) {
      const { data: chartReq } = await adminSupabase
        .from("chart_requirements")
        .select("requirements")
        .eq("report_type", resolvedReportType)
        .eq("is_active", true)
        .single();
      
      if (chartReq) {
        chartRequirements = `\n\n${chartReq.requirements}`;
      }
    }

    // Apply placeholder substitutions
    let systemPrompt = system_prompt_override || activePrompt.content;
    const LOGIN_URL = Deno.env.get("LOGIN_URL") || "https://example.com/login";
    const HERO_IMAGE_URL = Deno.env.get("HERO_IMAGE_URL") || "https://placehold.co/600x400";

    // Extract comparison items for metadata
    const comparisonItems = context
      ?.map(item => item.title)
      .filter(Boolean)
      .join(", ") || "";

    // Build substitution map
    const substitutions: Record<string, string> = {
      // Basic env variables
      "{{LOGIN_URL}}": LOGIN_URL,
      "{{HERO_IMAGE_URL}}": HERO_IMAGE_URL,
      
      // Design tokens - colors (HSL format)
      "{{PRIMARY_COLOR}}": lightColors.primary || "221 83% 53%",
      "{{SECONDARY_COLOR}}": lightColors.secondary || "220 13% 95%",
      "{{ACCENT_COLOR}}": lightColors.accent || "210 100% 95%",
      "{{SUCCESS_COLOR}}": lightColors.success || "142 71% 45%",
      "{{WARNING_COLOR}}": lightColors.warning || "38 92% 50%",
      "{{DANGER_COLOR}}": lightColors.destructive || "0 84% 60%",
      "{{MUTED_COLOR}}": lightColors.muted || "220 13% 95%",
      
      // Design tokens - typography
      "{{BRAND_FONT}}": typography?.fontFamilies?.sans || "'Inter', 'Helvetica Neue', Arial, sans-serif",
      "{{HEADING_FONT}}": typography?.fontFamilies?.heading || "'Sora', 'Inter', 'Helvetica Neue', Arial, sans-serif",
      "{{MONO_FONT}}": typography?.fontFamilies?.mono || "'Fira Code', 'SFMono-Regular', 'Menlo', monospace",
      
      // Report metadata
      "{{REPORT_TITLE}}": slug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
      "{{REPORT_SLUG}}": slug,
      "{{REPORT_TYPE}}": resolvedReportType || "general",
      "{{SUBJECT}}": subject,
      "{{COMPARISON_ITEMS}}": comparisonItems,
      "{{CONTEXT_COUNT}}": String(context?.length || 0),
      
      // Localization
      "{{CURRENCY}}": "£",
      "{{LOCALE}}": "en-GB",
      
      // Chart requirements
      "{{CHART_REQUIREMENTS}}": chartRequirements,
    };

    // Apply all substitutions
    for (const [placeholder, value] of Object.entries(substitutions)) {
      systemPrompt = systemPrompt.replace(new RegExp(placeholder, "g"), value);
    }

    // Append chart requirements if not already in prompt
    if (chartRequirements && !systemPrompt.includes("CRITICAL VISUALIZATION REQUIREMENTS")) {
      systemPrompt += chartRequirements;
    }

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

    // Check if cached dashboard exists and capture owner assignments
    const { data: existingDashboard, error: existingError } = await adminSupabase
      .from("dashboard")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    if (existingDashboard && existingDashboard.hash === hash) {
      console.log(`Cache hit for slug: ${slug}`);
      
      // Track analytics
      await adminSupabase.from("analytics_event").insert({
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

    console.log(`Cache miss for slug: ${slug}, invoking analysis service`);

    // Check user credits before generating new report
    const { data: userTokens, error: tokensError } = await adminSupabase
      .from("user_tokens")
      .select("tokens_remaining")
      .eq("user_id", user.id)
      .maybeSingle();

    if (tokensError) {
      console.error("Error checking user tokens:", tokensError);
      return respond(500, { error: "Failed to check user credits" });
    }

    // If no tokens record exists, create one with default values
    if (!userTokens) {
      console.log(`Creating default tokens record for user ${user.id}`);
      const { error: insertError } = await adminSupabase
        .from("user_tokens")
        .insert({
          user_id: user.id,
          tokens_remaining: 10,
          tokens_total: 10
        });

      if (insertError) {
        console.error("Failed to create tokens record:", insertError);
        return respond(500, { error: "Failed to initialize user credits" });
      }
    } else if (userTokens.tokens_remaining <= 0) {
      return respond(402, { 
        error: "Insufficient credits", 
        message: "You have no remaining credits to generate new reports. Please contact your administrator." 
      });
    }

    // Deduct credit
    const creditDeducted = await adminSupabase.rpc("deduct_user_token", { _user_id: user.id });
    
    if (creditDeducted.error || !creditDeducted.data) {
      console.error("Failed to deduct credit:", creditDeducted.error);
      return respond(402, { 
        error: "Failed to deduct credit", 
        message: "Unable to process credit deduction. Please try again." 
      });
    }

    const remainingCredits = userTokens ? userTokens.tokens_remaining - 1 : 9;
    console.log(`Credit deducted for user ${user.id}. Remaining: ${remainingCredits}`);

    // Call analysis service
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

    const thesysModel = model || Deno.env.get("THESYS_MODEL")?.trim();
    const modelToUse = thesysModel && thesysModel.length > 0 ? thesysModel : "c1/openai/gpt-5/v-20250930";
    
    console.log(`Using Thesys model: ${modelToUse}`);
    
    const c1Payload = {
      model: modelToUse,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: extendedUserMessage }
      ],
      response_format: { type: "json_object" }
    };

    const analysisEndpoints = [
      Deno.env.get("THESYS_ANALYSIS_URL")?.trim(),
      "https://api.thesys.dev/v1/embed/chat/completions"
    ]
      .filter((endpoint): endpoint is string => Boolean(endpoint && endpoint.length > 0))
      // Ensure we only attempt each endpoint once while preserving order.
      .filter((endpoint, index, array) => array.indexOf(endpoint) === index);

    if (analysisEndpoints.length === 0) {
      throw new Error("No analysis endpoints configured");
    }

    let c1Data: unknown;
    let lastErrorMessage = "";

    for (const endpoint of analysisEndpoints) {
      let response: Response;

      try {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${THESYS_API_KEY}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(c1Payload)
        });
      } catch (err) {
        lastErrorMessage = err instanceof Error ? err.message : String(err);
        console.error(`Analysis service call failed for ${endpoint}:`, lastErrorMessage);
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        const errorMessage = `Analysis service request failed: ${response.status} ${errorText}`;
        console.error(`Analysis service error from ${endpoint}:`, errorMessage);

        if (response.status === 404) {
          lastErrorMessage = errorMessage;
          continue;
        }

        throw new Error(errorMessage);
      }

      let apiResponse: any;
      const responseText = await response.text();
      
      console.log("Raw API response (first 500 chars):", responseText.substring(0, 500));
      
      try {
        apiResponse = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse API response as JSON:", parseError);
        throw new Error(`Invalid JSON response from analysis service: ${responseText.substring(0, 200)}`);
      }
      
      // Parse OpenAI-compatible response
      if (apiResponse.choices && apiResponse.choices[0]?.message?.content) {
        let content = apiResponse.choices[0].message.content;
        console.log("Message content (first 500 chars):", content.substring(0, 500));
        
        // Strip <content> tags if present (with any whitespace)
        content = content.replace(/^\s*<content>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
        
        // Decode HTML entities
        content = content
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&#39;/g, "'");
        
        console.log("Content after cleanup (first 500 chars):", content.substring(0, 500));
        
        try {
          c1Data = JSON.parse(content);
          console.log("Successfully parsed C1 data");
        } catch (jsonError) {
          console.error("Failed to parse content as JSON:", jsonError);
          console.error("Content length:", content.length);
          throw new Error("Failed to parse analysis response as JSON");
        }
      } else {
        console.error("Unexpected response structure:", JSON.stringify(apiResponse).substring(0, 500));
        throw new Error("Invalid response format from analysis service");
      }
      
      break;
    }

    if (c1Data === undefined) {
      throw new Error(lastErrorMessage || "Analysis service request failed");
    }

    console.log("Analysis response received");

    // Upsert dashboard - always set current user as owner
    const { error: upsertError } = await adminSupabase
      .from("dashboard")
      .upsert(
        {
          slug,
          hash,
          c1_response: c1Data,
          prompt_sha256: activePrompt.sha256,
          prompt_version: activePrompt.version,
          tenant_id,
          owner_id: user.id, // Always set to current user
          is_confidential,
          updated_at: new Date().toISOString()
        },
        { onConflict: "slug" }
      );

    if (upsertError) throw upsertError;

    // Track analytics
    await adminSupabase.from("analytics_event").insert({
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

    const errorMessage = (() => {
      if (error instanceof Error) {
        return error.message;
      }

      if (typeof error === "object" && error !== null) {
        const maybeMessage = (error as { message?: unknown }).message;
        if (typeof maybeMessage === "string" && maybeMessage.trim().length > 0) {
          return maybeMessage;
        }

        try {
          return JSON.stringify(error);
        } catch (_jsonError) {
          // fall through to default message below
        }
      }

      if (typeof error === "string" && error.trim().length > 0) {
        return error;
      }

      return "Unknown error";
    })();

    return respond(500, { error: errorMessage });
  }
});
