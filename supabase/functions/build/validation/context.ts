/**
 * Context validation and security enrichment
 * Handles validation of context items and security data extraction
 */

export interface ContextItem {
  id: string;
  title: string;
  source_url: string;
  captured_at: string;
  excerpt: string;
  tags: string[];
  metadata?: Record<string, unknown>;
}

export interface SecuritySummary {
  kevTotal: number | null;
  kevOpen: number | null;
  kevClosed: number | null;
  cveTotal: number;
  cveIds: string[];
  mttrHours: number | null;
  mttrDays: number | null;
  mttrNote: string | null;
  ownedLinks: string[];
}

export interface EnrichedContextResult {
  context: ContextItem[];
  summary: SecuritySummary | null;
}

const OWNED_DOMAINS = ["comparethecloud.net", "disruptive.live"];

/**
 * Validate a context item structure
 */
export function validateContextItem(item: unknown): ContextItem | null {
  if (!item || typeof item !== 'object') return null;
  const candidate = item as Record<string, unknown>;
  
  if (typeof candidate.id !== 'string' || candidate.id.length === 0 || candidate.id.length > 128) return null;
  if (typeof candidate.title !== 'string' || candidate.title.length === 0 || candidate.title.length > 512) return null;
  if (typeof candidate.source_url !== 'string' || candidate.source_url.length === 0 || candidate.source_url.length > 2048) return null;
  if (typeof candidate.captured_at !== 'string' || candidate.captured_at.length === 0 || candidate.captured_at.length > 64) return null;
  if (typeof candidate.excerpt !== 'string' || candidate.excerpt.length === 0 || candidate.excerpt.length > 5000) return null;
  if (!Array.isArray(candidate.tags) || candidate.tags.length > 32) return null;
  if (!candidate.tags.every(tag => typeof tag === 'string' && tag.length > 0 && tag.length <= 64)) return null;
  
  return {
    id: candidate.id,
    title: candidate.title,
    source_url: candidate.source_url,
    captured_at: candidate.captured_at,
    excerpt: candidate.excerpt,
    tags: candidate.tags as string[],
    metadata: candidate.metadata && typeof candidate.metadata === 'object' ? candidate.metadata as Record<string, unknown> : undefined,
  };
}

function normaliseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

/**
 * Enrich context items with security metadata
 */
export function enrichSecurityContext(rawContext: ContextItem[]): EnrichedContextResult {
  const enrichedContext: ContextItem[] = rawContext.map((item) => ({
    ...item,
    tags: Array.isArray(item.tags) ? [...item.tags] : [],
    metadata: item.metadata ? { ...item.metadata } : undefined,
  }));

  const kevTotals: number[] = [];
  const kevOpen: number[] = [];
  const kevClosed: number[] = [];
  const cveTotals: number[] = [];
  const mttrHours: number[] = [];
  const mttrDays: number[] = [];
  let mttrNote: string | null = null;

  const cveIds = new Set<string>();
  const ownedLinks = new Set<string>();

  const kevTagged = new Set<number>();

  enrichedContext.forEach((item, index) => {
    const combined = `${item.title ?? ""} ${item.excerpt ?? ""}`;
    const cveMatches = combined.match(/CVE-\d{4}-\d{4,7}/gi);
    if (cveMatches) {
      cveMatches.forEach((match) => cveIds.add(match.toUpperCase()));
    }

    const tags = Array.isArray(item.tags)
      ? item.tags.filter((tag): tag is string => typeof tag === "string")
      : [];
    if (tags.some((tag) => tag.toLowerCase().includes("kev"))) {
      kevTagged.add(index);
    }

    const addOwnedLink = (value: string | undefined) => {
      if (!value) return;
      try {
        const url = new URL(value);
        if (OWNED_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) {
          ownedLinks.add(url.toString());
        }
      } catch (_err) {
        // ignore invalid URLs
      }
    };

    if (item.source_url) {
      addOwnedLink(item.source_url);
    }

    const metadata = item.metadata && typeof item.metadata === "object" ? item.metadata as Record<string, unknown> : null;
    if (!metadata) {
      return;
    }

    for (const [key, value] of Object.entries(metadata)) {
      const lowerKey = key.toLowerCase();
      const numeric = normaliseNumber(value);

      if (numeric !== null) {
        if (lowerKey.includes("kev") && lowerKey.includes("total")) {
          kevTotals.push(numeric);
        } else if (lowerKey.includes("kev") && lowerKey.includes("open")) {
          kevOpen.push(numeric);
        } else if (lowerKey.includes("kev") && (lowerKey.includes("close") || lowerKey.includes("resolved"))) {
          kevClosed.push(numeric);
        } else if (lowerKey.includes("cve") && (lowerKey.includes("total") || lowerKey.includes("count"))) {
          cveTotals.push(numeric);
        } else if (lowerKey.includes("mttr") && lowerKey.includes("hour")) {
          mttrHours.push(numeric);
        } else if (lowerKey.includes("mttr") && lowerKey.includes("day")) {
          mttrDays.push(numeric);
        }
      } else if (typeof value === "string" && lowerKey.includes("mttr") && !mttrNote) {
        mttrNote = value;
      }

      if (lowerKey.includes("owned") && lowerKey.includes("url")) {
        if (typeof value === "string") {
          addOwnedLink(value);
        } else if (Array.isArray(value)) {
          value.forEach((entry) => {
            if (typeof entry === "string") {
              addOwnedLink(entry);
            } else if (entry && typeof entry === "object") {
              const maybeUrl = (entry as Record<string, unknown>).url;
              if (typeof maybeUrl === "string") {
                addOwnedLink(maybeUrl);
              }
            }
          });
        } else if (value && typeof value === "object") {
          const maybeUrl = (value as Record<string, unknown>).url;
          if (typeof maybeUrl === "string") {
            addOwnedLink(maybeUrl);
          }
        }
      }

      if (lowerKey.includes("cve")) {
        if (typeof value === "string" && /CVE-\d{4}-\d{4,7}/i.test(value)) {
          value.match(/CVE-\d{4}-\d{4,7}/gi)?.forEach((match) => cveIds.add(match.toUpperCase()));
        } else if (Array.isArray(value)) {
          value.forEach((entry) => {
            if (typeof entry === "string" && /CVE-\d{4}-\d{4,7}/i.test(entry)) {
              entry.match(/CVE-\d{4}-\d{4,7}/gi)?.forEach((match) => cveIds.add(match.toUpperCase()));
            }
          });
        }
      }
    }
  });

  const pickMax = (values: number[], fallback: number | null = null): number | null => {
    if (values.length === 0) return fallback;
    return Math.max(...values);
  };

  const pickAverage = (values: number[]): number | null => {
    if (values.length === 0) return null;
    const total = values.reduce((sum, value) => sum + value, 0);
    return total / values.length;
  };

  const kevTotal = pickMax(kevTotals, kevTagged.size > 0 ? kevTagged.size : null);
  const kevOpenCount = pickMax(kevOpen, null);
  const kevClosedCount = pickMax(kevClosed, null);
  const cveTotal = pickMax(cveTotals, cveIds.size);
  const avgMttrHours = pickAverage(mttrHours);
  const avgMttrDays = pickAverage(mttrDays);

  const hasSummary = Boolean(
    kevTotal !== null ||
    kevOpenCount !== null ||
    kevClosedCount !== null ||
    cveTotal !== null ||
    avgMttrHours !== null ||
    avgMttrDays !== null ||
    mttrNote ||
    ownedLinks.size > 0,
  );

  let summary: SecuritySummary | null = null;

  if (hasSummary) {
    summary = {
      kevTotal,
      kevOpen: kevOpenCount,
      kevClosed: kevClosedCount,
      cveTotal: cveTotal ?? cveIds.size,
      cveIds: Array.from(cveIds).sort(),
      mttrHours: avgMttrHours,
      mttrDays: avgMttrDays,
      mttrNote,
      ownedLinks: Array.from(ownedLinks),
    };

    const summaryLines: string[] = [];
    if (kevTotal !== null) summaryLines.push(`KEV total ${kevTotal}`);
    if (kevOpenCount !== null) summaryLines.push(`Open KEV ${kevOpenCount}`);
    if (kevClosedCount !== null) summaryLines.push(`Closed KEV ${kevClosedCount}`);
    if (cveTotal !== null) summaryLines.push(`CVE references ${cveTotal}`);
    if (avgMttrHours !== null) summaryLines.push(`MTTR ${avgMttrHours.toFixed(1)}h`);
    if (avgMttrDays !== null) summaryLines.push(`MTTR ${avgMttrDays.toFixed(1)}d`);
    if (mttrNote) summaryLines.push(`Note ${mttrNote}`);
    if (ownedLinks.size > 0) summaryLines.push(`Owned links ${Array.from(ownedLinks).join(", ")}`);

    const summaryContext: ContextItem = {
      id: "ctx_security_snapshot",
      title: "Security response snapshot",
      source_url: "internal://security-summary",
      captured_at: "1970-01-01T00:00:00Z",
      excerpt: summaryLines.join(" \u2014 "),
      tags: ["security", "kev", "cve", "mttr", ...(ownedLinks.size > 0 ? ["owned"] : [])],
      metadata: {
        security_summary: summary,
      },
    };

    const alreadyHasSummary = enrichedContext.some((item) => item.id === summaryContext.id);
    if (!alreadyHasSummary && enrichedContext.length < 50) {
      enrichedContext.push(summaryContext);
    }
  }

  return { context: enrichedContext, summary };
}
