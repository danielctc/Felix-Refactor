export interface BuildContextItem {
  id: string;
  title: string;
  source_url: string;
  captured_at: string;
  excerpt: string;
  tags: string[];
}

export interface NormaliseOptions {
  fallbackCapturedAt: string;
  maxItems: number;
  idPrefix?: string;
  existingIds?: Set<string>;
}

function toStringOrNull(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return null;
}

function safeUrl(value: unknown, fallbackId: string): string {
  const stringValue = toStringOrNull(value);

  if (!stringValue) {
    return `https://rube.local/${fallbackId}`;
  }

  try {
    const url = new URL(stringValue);
    if (!url.protocol || !url.host) {
      return `https://rube.local/${fallbackId}`;
    }

    return url.toString();
  } catch (_error) {
    return `https://rube.local/${fallbackId}`;
  }
}

function coerceTags(value: unknown): string[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .map(item => toStringOrNull(item))
      .filter((tag): tag is string => Boolean(tag));
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map(piece => piece.trim())
      .filter(Boolean);
  }

  return [];
}

function extractArrayFromEnvelope(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw;
  }

  if (raw && typeof raw === "object") {
    if (Array.isArray((raw as { insights?: unknown }).insights)) {
      return (raw as { insights: unknown[] }).insights;
    }

    if (Array.isArray((raw as { context?: unknown }).context)) {
      return (raw as { context: unknown[] }).context;
    }

    if ("data" in raw) {
      return extractArrayFromEnvelope((raw as { data: unknown }).data);
    }
  }

  return [];
}

export function normaliseRubeInsights(
  raw: unknown,
  options: NormaliseOptions,
): BuildContextItem[] {
  const { fallbackCapturedAt, maxItems, idPrefix = "rube", existingIds } = options;
  const envelope = extractArrayFromEnvelope(raw);

  const ids = existingIds ? new Set(existingIds) : new Set<string>();

  const items: BuildContextItem[] = [];

  for (let index = 0; index < envelope.length && items.length < maxItems; index += 1) {
    const candidate = envelope[index];
    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    const maybeId =
      toStringOrNull((candidate as Record<string, unknown>).id) ||
      toStringOrNull((candidate as Record<string, unknown>).insight_id) ||
      toStringOrNull((candidate as Record<string, unknown>).slug) ||
      toStringOrNull((candidate as Record<string, unknown>).uuid) ||
      null;

    const generatedId = `${idPrefix}-${index + 1}`;
    const id = maybeId && !ids.has(maybeId) ? maybeId : generatedId;

    if (ids.has(id)) {
      continue;
    }

    ids.add(id);

    const title =
      toStringOrNull((candidate as Record<string, unknown>).title) ||
      toStringOrNull((candidate as Record<string, unknown>).heading) ||
      toStringOrNull((candidate as Record<string, unknown>).name) ||
      `Rube Insight #${index + 1}`;

    const excerpt =
      toStringOrNull((candidate as Record<string, unknown>).excerpt) ||
      toStringOrNull((candidate as Record<string, unknown>).summary) ||
      toStringOrNull((candidate as Record<string, unknown>).content) ||
      `No summary provided for ${title}`;

    const rawCaptured =
      toStringOrNull((candidate as Record<string, unknown>).captured_at) ||
      toStringOrNull((candidate as Record<string, unknown>).capturedAt) ||
      toStringOrNull((candidate as Record<string, unknown>).timestamp) ||
      toStringOrNull((candidate as Record<string, unknown>).updated_at) ||
      fallbackCapturedAt;

    const captured_at = rawCaptured && rawCaptured.length > 0 ? rawCaptured : fallbackCapturedAt;

    const source_url = safeUrl(
      (candidate as Record<string, unknown>).source_url ??
        (candidate as Record<string, unknown>).url ??
        (candidate as Record<string, unknown>).link ??
        (candidate as Record<string, unknown>).href,
      id,
    ) ?? `https://rube.local/${id}`;

    const tags = coerceTags(
      (candidate as Record<string, unknown>).tags ??
        (candidate as Record<string, unknown>).labels ??
        (candidate as Record<string, unknown>).keywords ??
        (candidate as Record<string, unknown>).topics,
    );

    items.push({ id, title, excerpt, captured_at, source_url, tags });
  }

  return items.slice(0, maxItems);
}

export interface ShouldUseRubeOptions {
  enabled: boolean;
  availableSlots: number;
  contextLength: number;
  minContext: number;
}

export function shouldUseRubeInsights(options: ShouldUseRubeOptions): boolean {
  const { enabled, availableSlots, contextLength, minContext } = options;
  if (!enabled) {
    return false;
  }

  if (availableSlots <= 0) {
    return false;
  }

  return contextLength >= minContext;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

export function resolveRubeFunctionUrl(
  supabaseUrl?: string | null,
  overrideUrl?: string | null,
): string | null {
  const trimmedOverride = overrideUrl?.trim();
  if (trimmedOverride) {
    return stripTrailingSlash(trimmedOverride);
  }

  const trimmedBase = supabaseUrl?.trim();
  if (!trimmedBase) {
    return null;
  }

  if (!trimmedBase.includes(".supabase.co")) {
    return null;
  }

  return `${stripTrailingSlash(trimmedBase.replace(".supabase.co", ".functions.supabase.co"))}/rube-mcp`;
}
