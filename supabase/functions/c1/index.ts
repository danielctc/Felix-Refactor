import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { buildThesysPayload } from "./payload.ts";

const THESYS_API_URL = "https://api.thesys.dev/v1/chat/completions";
const DEFAULT_SYSTEM_PROMPT = "You generate UI.";

const ENRICHMENT_TOOLS_PATH = "/tools";

interface EnrichmentToolsEnvelope {
  tools?: unknown[];
}

async function fetchEnrichmentTools(): Promise<unknown[]> {
  const baseUrl = Deno.env.get("ENRICHMENT_SERVICE_API_URL")?.trim();
  const token = Deno.env.get("ENRICHMENT_SERVICE_TOKEN")?.trim();

  console.log("🔧 [C1] Attempting to fetch enrichment tools...");
  console.log(`🔧 [C1] ENRICHMENT_SERVICE_API_URL configured: ${!!baseUrl}`);
  console.log(`🔧 [C1] ENRICHMENT_SERVICE_TOKEN configured: ${!!token}`);

  if (!baseUrl || !token) {
    console.warn("⚠️ [C1] Enrichment service configuration is missing. Skipping tool fetch.");
    return [];
  }

  const url = `${baseUrl.replace(/\/$/, "")}${ENRICHMENT_TOOLS_PATH}`;
  console.log(`🔧 [C1] Fetching tools from: ${url}`);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    console.log(`🔧 [C1] enrichment tools fetch response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `❌ [C1] Failed to fetch enrichment tools (${response.status}): ${errorText}`,
      );
      return [];
    }

    const data = (await response.json()) as EnrichmentToolsEnvelope | unknown[];

    if (Array.isArray(data)) {
      console.log(`✅ [C1] Fetched ${data.length} enrichment tools (array format)`);
      return data;
    }

    if (Array.isArray(data?.tools)) {
      console.log(`✅ [C1] Fetched ${data.tools.length} enrichment tools (envelope format)`);
      return data.tools;
    }

    console.warn("⚠️ [C1] Enrichment tools response was not in expected format");
    return [];
  } catch (error) {
    console.error("❌ [C1] Error fetching enrichment tools", error);
    return [];
  }
}

interface C1RequestBody {
  prompt?: string;
  systemPrompt?: string;
  controlFrame?: unknown;
}

interface ChatCompletionChoice {
  message?: { content?: string };
}

interface ChatCompletionResponse {
  choices?: ChatCompletionChoice[];
  error?: { message?: string };
}

const createErrorResponse = (message: string, status = 500) =>
  new Response(message, {
    status,
    headers: { "Content-Type": "text/plain" },
  });

serve(async (req) => {
  if (req.method !== "POST") {
    return createErrorResponse("Method not allowed", 405);
  }

  // Authenticate the request
  const authHeader = req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return createErrorResponse("Unauthorized: Missing or invalid authorization header", 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  
  if (!supabaseUrl || !serviceRoleKey) {
    console.error("Missing Supabase configuration");
    return createErrorResponse("Server configuration error", 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const token = authHeader.replace("Bearer ", "");
  
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);

  if (authError || !user) {
    console.error("Authentication failed", authError);
    return createErrorResponse("Unauthorized: Invalid token", 401);
  }

  let prompt: string | undefined;
  let systemPromptOverride: string | undefined;
  let controlFrame: unknown;

  try {
    const body = (await req.json()) as C1RequestBody;
    prompt = body.prompt?.trim();
    systemPromptOverride = body.systemPrompt?.trim();
    controlFrame = body.controlFrame;
  } catch (err) {
    console.error("Failed to parse request body", err);
    return createErrorResponse("Invalid JSON payload", 400);
  }

  if (!prompt) {
    return createErrorResponse("Prompt is required", 400);
  }

  const apiKey = Deno.env.get("THESYS_API_KEY");
  if (!apiKey) {
    console.error("Missing THESYS_API_KEY environment variable");
    return createErrorResponse("Server configuration error", 500);
  }

  const tools = await fetchEnrichmentTools();
  
  console.log(`📦 [C1] Building Thesys payload with ${tools.length} tools`);
  if (tools.length > 0) {
    console.log(`📦 [C1] Tool names: ${tools.map((t: any) => t?.function?.name || 'unknown').join(', ')}`);
  }

  const payload = buildThesysPayload({
    model: "c1/anthropic/claude-sonnet-4/v-20250930",
    prompt,
    systemPrompt: systemPromptOverride && systemPromptOverride.length > 0
      ? systemPromptOverride
      : DEFAULT_SYSTEM_PROMPT,
    controlFrame,
    tools,
  });

  try {
    const response = await fetch(THESYS_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Thesys API returned error", response.status, errorText);
      return createErrorResponse("Failed to generate dashboard", 502);
    }

    const data = (await response.json()) as ChatCompletionResponse;
    const content = data.choices?.[0]?.message?.content ?? "";

    return new Response(content, {
      headers: { "Content-Type": "text/plain" },
    });
  } catch (err) {
    console.error("Error calling Thesys API", err);
    return createErrorResponse("Failed to contact Thesys API", 502);
  }
});
