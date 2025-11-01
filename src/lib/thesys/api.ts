export interface RequestC1Options {
  readonly signal?: AbortSignal;
  readonly endpoint?: string;
}

const DEFAULT_ENDPOINT = "/api/c1";

export async function requestC1(
  prompt: string,
  options: RequestC1Options = {},
): Promise<string> {
  const trimmedPrompt = prompt.trim();

  if (!trimmedPrompt) {
    throw new Error("Prompt is required");
  }

  const response = await fetch(options.endpoint ?? DEFAULT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: trimmedPrompt }),
    signal: options.signal,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with status ${response.status}`);
  }

  return response.text();
}
