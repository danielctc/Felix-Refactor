const SECRET_ENV_KEYS = [
  "RUBE_MCP_TOKEN",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_ANON_KEY",
  "OPENAI_API_KEY",
  "THESYS_API_KEY",
  "ANTHROPIC_API_KEY",
];

export const REDACTION_REPLACEMENT = "[REDACTED]";

export function getEnvValue(key: string): string | undefined {
  try {
    // @ts-ignore - Deno is available in edge function runtime
    if (typeof Deno !== "undefined" && typeof Deno.env?.get === "function") {
      // @ts-ignore - Deno is available in edge function runtime
      return Deno.env.get(key) ?? undefined;
    }
  } catch (error) {
    console.warn(`Unable to read Deno.env for ${key}:`, error);
  }

  if (typeof process !== "undefined" && typeof process.env !== "undefined") {
    return process.env[key] ?? undefined;
  }

  return undefined;
}

function collectSecretValues(extraSecrets: string[] = []): string[] {
  const envSecrets = SECRET_ENV_KEYS
    .map((key) => getEnvValue(key))
    .filter((value): value is string => typeof value === "string" && value.length >= 8);

  return [...envSecrets, ...extraSecrets.filter((value) => value.length >= 8)];
}

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9]{16,}/g, // OpenAI style keys
  /(?:eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,})/g, // JWT tokens
  /(?:Bearer\s+[A-Za-z0-9._-]{20,})/g,
  /[A-Za-z0-9_-]{40,}/g, // Long opaque tokens
];

export function redactString(value: string, extraSecrets: string[] = []): string {
  let sanitized = value;

  for (const secret of collectSecretValues(extraSecrets)) {
    sanitized = sanitized.split(secret).join(REDACTION_REPLACEMENT);
  }

  for (const pattern of SECRET_PATTERNS) {
    sanitized = sanitized.replace(pattern, REDACTION_REPLACEMENT);
  }

  return sanitized;
}

export function redactValue<T>(value: T, extraSecrets: string[] = []): T {
  if (typeof value === "string") {
    return redactString(value, extraSecrets) as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, extraSecrets)) as T;
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, val]) => [
      key,
      redactValue(val, extraSecrets),
    ]);

    return Object.fromEntries(entries) as T;
  }

  return value;
}

export function redactObject<T>(input: T, extraSecrets: string[] = []): T {
  return redactValue(input, extraSecrets);
}
