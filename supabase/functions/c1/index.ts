// Use Deno global types to avoid https:// import issues in dev environment
declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: {
    get(key: string): string | undefined;
  };
};

declare function createClient(url: string, key: string, options?: any): any;

import { buildThesysPayload } from "./payload.ts";

// Thesys API Configuration
// Model identifier - update this when Thesys releases new models
// Check https://docs.thesys.dev for current model names
const THESYS_MODEL = "c1/openai/gpt-5/v-20250930";
const THESYS_API_URL = "https://api.thesys.dev/v1/chat/completions";
const DEFAULT_SYSTEM_PROMPT = "You generate UI.";
const ENABLE_CONTROL_FRAME = Deno.env.get("C1_ENABLE_CONTROL_FRAME") === "true";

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

Deno.serve(async (req: Request) => {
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

  const payload = buildThesysPayload({
    model: THESYS_MODEL,
    prompt,
    systemPrompt: systemPromptOverride && systemPromptOverride.length > 0
      ? systemPromptOverride
      : DEFAULT_SYSTEM_PROMPT,
    controlFrame: ENABLE_CONTROL_FRAME ? controlFrame : undefined,
    includeControlFrame: ENABLE_CONTROL_FRAME,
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
      
      // Check for model-specific errors
      if (errorText.includes("model") || errorText.includes("not found")) {
        console.error(`Invalid model identifier: ${THESYS_MODEL}`);
        return createErrorResponse(`Model configuration error. Current model: ${THESYS_MODEL}`, 502);
      }
      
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
