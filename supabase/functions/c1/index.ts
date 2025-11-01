import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const THESYS_API_URL = "https://api.thesys.dev/v1/chat/completions";
const DEFAULT_SYSTEM_PROMPT = "You generate UI.";

interface C1RequestBody {
  prompt?: string;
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

  let prompt: string | undefined;

  try {
    const body = (await req.json()) as C1RequestBody;
    prompt = body.prompt?.trim();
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

  const payload = {
    model: "c1-model-name",
    messages: [
      { role: "system" as const, content: DEFAULT_SYSTEM_PROMPT },
      { role: "user" as const, content: prompt },
    ],
    stream: false,
  };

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
