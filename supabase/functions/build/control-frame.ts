// @ts-nocheck
export type RuntimeVariables = Record<string, unknown>;

const PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

function substituteString(template: string, variables: RuntimeVariables): string {
  return template.replace(PLACEHOLDER_REGEX, (_, key: string) => {
    const value = variables[key];

    if (value === undefined || value === null) {
      return "";
    }

    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      return String(value);
    }

    try {
      return JSON.stringify(value);
    } catch (_error) {
      return "";
    }
  });
}

export function applyControlFrameTemplate(
  template: unknown,
  variables: RuntimeVariables,
): unknown {
  if (template === null || template === undefined) {
    return template;
  }

  if (typeof template === "string") {
    return substituteString(template, variables);
  }

  if (Array.isArray(template)) {
    return template.map((item) => applyControlFrameTemplate(item, variables));
  }

  if (typeof template === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(template as Record<string, unknown>)) {
      result[key] = applyControlFrameTemplate(value, variables);
    }
    return result;
  }

  return template;
}

export interface ChatMessage {
  role: "system" | "user";
  content: string;
  name?: string;
}

export function buildThesysMessages(
  systemPrompt: string,
  controlFrame: Record<string, unknown> | string | null,
  userContent: string,
): ChatMessage[] {
  // Append JSON instruction to system prompt to satisfy OpenAI's json_object response_format requirement
  const systemPromptWithJson = `${systemPrompt}\n\nIMPORTANT: You must respond with valid JSON.`;
  
  const messages: ChatMessage[] = [{ role: "system", content: systemPromptWithJson }];

  if (controlFrame) {
    const content = typeof controlFrame === "string" ? controlFrame : JSON.stringify(controlFrame);
    messages.push({ role: "system", name: "control_frame", content });
  }

  messages.push({ role: "user", content: userContent });
  return messages;
}
