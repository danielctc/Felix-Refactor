/**
 * Enhanced Rube integration with social sentiment and community data collection
 */

export interface BuildContextItem {
  id: string;
  title: string;
  source_url: string;
  captured_at: string;
  excerpt: string;
  tags: string[];
  metadata?: {
    sentiment?: 'positive' | 'negative' | 'neutral';
    upvotes?: number;
    subreddit?: string;
    comment_type?: 'reddit' | 'github' | 'stackoverflow';
    github_stats?: {
      stars?: number;
      forks?: number;
      open_issues?: number;
      watchers?: number;
    };
  };
}

export interface NormaliseOptions {
  fallbackCapturedAt: string;
  maxItems: number;
  idPrefix?: string;
  existingIds?: Set<string>;
}

export interface SocialSentimentData {
  positive: Array<{
    text: string;
    upvotes: number;
    subreddit?: string;
    permalink?: string;
    sentiment: 'positive';
  }>;
  negative: Array<{
    text: string;
    upvotes: number;
    subreddit?: string;
    permalink?: string;
    sentiment: 'negative';
  }>;
}

export interface CommunityStats {
  github?: {
    stars: number;
    forks: number;
    open_issues: number;
    watchers?: number;
    repository_url: string;
  };
  stackoverflow?: {
    questions: number;
    tag_url: string;
  };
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

/**
 * Extracts social sentiment data from Rube insights
 */
export function extractSocialSentiment(insights: BuildContextItem[]): SocialSentimentData {
  const sentiment: SocialSentimentData = { positive: [], negative: [] };
  
  for (const item of insights) {
    // Check if this is a Reddit comment
    const isReddit = item.tags.some(tag => tag.toLowerCase().includes('reddit')) ||
                     item.source_url.includes('reddit.com') ||
                     item.metadata?.comment_type === 'reddit';
    
    if (!isReddit) continue;
    
    const itemSentiment = item.metadata?.sentiment || 'neutral';
    const upvotes = item.metadata?.upvotes || 0;
    
    // Extract subreddit from URL or metadata
    let subreddit: string | undefined;
    try {
      const url = new URL(item.source_url);
      const match = url.pathname.match(/\/r\/([^\/]+)/);
      if (match) subreddit = match[1];
    } catch {}
    
    const comment = {
      text: item.excerpt,
      upvotes,
      subreddit: subreddit || item.metadata?.subreddit,
      permalink: item.source_url,
      sentiment: itemSentiment
    };
    
    if (itemSentiment === 'positive') {
      sentiment.positive.push({ ...comment, sentiment: 'positive' });
    } else if (itemSentiment === 'negative') {
      sentiment.negative.push({ ...comment, sentiment: 'negative' });
    }
  }
  
  // Sort by upvotes
  sentiment.positive.sort((a, b) => b.upvotes - a.upvotes);
  sentiment.negative.sort((a, b) => b.upvotes - a.upvotes);
  
  return sentiment;
}

/**
 * Extracts community activity stats from Rube insights
 */
export function extractCommunityStats(insights: BuildContextItem[]): CommunityStats {
  const stats: CommunityStats = {};
  
  for (const item of insights) {
    // Check for GitHub stats
    if (item.tags.some(tag => tag.toLowerCase().includes('github')) || 
        item.source_url.includes('github.com')) {
      if (item.metadata?.github_stats) {
        stats.github = {
          stars: item.metadata.github_stats.stars || 0,
          forks: item.metadata.github_stats.forks || 0,
          open_issues: item.metadata.github_stats.open_issues || 0,
          watchers: item.metadata.github_stats.watchers,
          repository_url: item.source_url
        };
      }
    }
    
    // Check for Stack Overflow stats
    if (item.tags.some(tag => tag.toLowerCase().includes('stackoverflow')) ||
        item.source_url.includes('stackoverflow.com')) {
      // Parse question count from excerpt if available
      const questionMatch = item.excerpt.match(/(\d+)\s+questions?/i);
      if (questionMatch) {
        stats.stackoverflow = {
          questions: parseInt(questionMatch[1], 10),
          tag_url: item.source_url
        };
      }
    }
  }
  
  return stats;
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
    
    // Extract metadata for social sentiment and community stats
    const metadata: BuildContextItem['metadata'] = {};
    const rawMetadata = (candidate as Record<string, unknown>).metadata;
    
    if (rawMetadata && typeof rawMetadata === 'object') {
      const meta = rawMetadata as Record<string, unknown>;
      
      if (meta.sentiment && ['positive', 'negative', 'neutral'].includes(String(meta.sentiment))) {
        metadata.sentiment = meta.sentiment as 'positive' | 'negative' | 'neutral';
      }
      
      if (typeof meta.upvotes === 'number') {
        metadata.upvotes = meta.upvotes;
      }
      
      if (typeof meta.subreddit === 'string') {
        metadata.subreddit = meta.subreddit;
      }
      
      if (meta.comment_type && ['reddit', 'github', 'stackoverflow'].includes(String(meta.comment_type))) {
        metadata.comment_type = meta.comment_type as 'reddit' | 'github' | 'stackoverflow';
      }
      
      if (meta.github_stats && typeof meta.github_stats === 'object') {
        const githubMeta = meta.github_stats as Record<string, unknown>;
        metadata.github_stats = {
          stars: typeof githubMeta.stars === 'number' ? githubMeta.stars : undefined,
          forks: typeof githubMeta.forks === 'number' ? githubMeta.forks : undefined,
          open_issues: typeof githubMeta.open_issues === 'number' ? githubMeta.open_issues : undefined,
          watchers: typeof githubMeta.watchers === 'number' ? githubMeta.watchers : undefined,
        };
      }
    }

    items.push({ 
      id, 
      title, 
      excerpt, 
      captured_at, 
      source_url, 
      tags,
      ...(Object.keys(metadata).length > 0 ? { metadata } : {})
    });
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
