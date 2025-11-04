export interface ValidationViolation {
  code: string;
  message: string;
  path: string;
  severity?: "error" | "warning";
}

export class ValidationError extends Error {
  readonly violations: ValidationViolation[];

  constructor(message: string, violations: ValidationViolation[]) {
    super(message);
    this.name = "ValidationError";
    this.violations = violations;
  }
}

const SECTION_ORDER: readonly string[] = [
  "title",
  "type",
  "as_of",
  "hero",
  "cta",
  "kpis",
  "learn",
  "adoption_and_demand",
  "risk_and_remedy",
  "deployments",
  "value_levers",
  "costs",
  "skills",
  "sentiment",
  "tools_and_alternatives",
  "partners",
  "demo_availability",
  "pilot_or_eval_plan",
  "actions_next_30d",
  "charts",
  "sources",
  "needs_more_context",
  "missing_topics",
  "disclaimer",
];

const ALLOWED_CHART_THEMES = new Set([
  "default",
  "financial",
  "security",
  "performance",
  "custom",
]);

export const BANNED_DOMAINS = [
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "x.com",
  "twitter.com",
];

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function enforceSectionOrder(
  data: Record<string, unknown>,
  violations: ValidationViolation[],
): Record<string, unknown> {
  const presentInSpec = Object.keys(data).filter((key) => SECTION_ORDER.includes(key));
  const canonicalOrder = SECTION_ORDER.filter((key) => Object.prototype.hasOwnProperty.call(data, key));

  const requiresReorder = presentInSpec.length !== canonicalOrder.length ||
    presentInSpec.some((key, index) => key !== canonicalOrder[index]);

  const reordered: Record<string, unknown> = {};
  for (const key of canonicalOrder) {
    reordered[key] = data[key];
  }

  for (const key of Object.keys(data)) {
    if (!SECTION_ORDER.includes(key)) {
      reordered[key] = data[key];
    }
  }

  if (requiresReorder) {
    violations.push({
      code: "section.order",
      message: "Sections are out of order and were normalised to match the specification.",
      path: "",
      severity: "warning",
    });
  }

  return reordered;
}

function ensureChartThemes(
  data: Record<string, unknown>,
  violations: ValidationViolation[],
) {
  const chartGroups: Array<{ charts?: unknown; path: string }> = [
    { charts: (data.adoption_and_demand as Record<string, unknown> | undefined)?.charts, path: "adoption_and_demand.charts" },
    { charts: data.charts, path: "charts" },
  ];

  for (const group of chartGroups) {
    if (!Array.isArray(group.charts)) continue;

    group.charts.forEach((chart, index) => {
      if (!chart || typeof chart !== "object") return;
      const chartRecord = chart as Record<string, unknown>;
      const theme = chartRecord.theme;
      if (typeof theme === "string" && ALLOWED_CHART_THEMES.has(theme)) {
        return;
      }

      chartRecord.theme = "default";
      violations.push({
        code: "charts.theme",
        message: "Charts must declare a supported theme. Falling back to the default palette.",
        path: `${group.path}[${index}]`,
        severity: "warning",
      });
    });
  }
}

function ensureDemoAvailability(
  data: Record<string, unknown>,
) {
  const demo = data.demo_availability;
  if (!demo || typeof demo !== "object" || Array.isArray(demo)) {
    throw new ValidationError("Demo availability block is missing from the analysis response.", [
      {
        code: "demo_availability.missing",
        message: "The demo_availability block must be present and formatted as an object.",
        path: "demo_availability",
      },
    ]);
  }

  const record = demo as Record<string, unknown>;

  if (typeof record.available !== "boolean") {
    throw new ValidationError("Demo availability must include an explicit available boolean.", [
      {
        code: "demo_availability.available",
        message: "Provide available as a boolean flag (true/false).",
        path: "demo_availability.available",
      },
    ]);
  }

  const sanitised: Record<string, unknown> = { available: record.available };

  const trimString = (value: unknown): string | undefined => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const accessSteps = trimString(record.access_steps);
  if (!accessSteps) {
    throw new ValidationError("Demo availability must explain how to access or request a demo.", [
      {
        code: "demo_availability.access_steps",
        message: "Include access_steps describing the path to a demo or the reason it is unavailable.",
        path: "demo_availability.access_steps",
      },
    ]);
  }
  sanitised.access_steps = accessSteps;

  const format = trimString(record.format);
  if (format) {
    sanitised.format = format;
  }

  const contact = trimString(record.contact);
  if (contact) {
    sanitised.contact = contact;
  }

  const evidence = record.evidence;
  if (!Array.isArray(evidence)) {
    throw new ValidationError("Demo availability evidence must be an array.", [
      {
        code: "demo_availability.evidence",
        message: "Provide evidence as an array of objects.",
        path: "demo_availability.evidence",
      },
    ]);
  }

  const sanitisedEvidence = evidence
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .map((item) => item as Record<string, unknown>)
    .map((item, index) => {
      const summary = trimString(item.summary);
      const source = trimString(item.source);
      const permalink = trimString(item.permalink);
      const lastVerifiedRaw = trimString(item.last_verified);

      if (!summary || !source || !permalink || !lastVerifiedRaw) {
        throw new ValidationError("Each demo evidence entry must include summary, source, permalink, and last_verified.", [
          {
            code: "demo_availability.evidence.fields",
            message: "Evidence item " + (index + 1) + " is missing required fields.",
            path: `demo_availability.evidence[${index}]`,
          },
        ]);
      }

      const timestamp = Date.parse(lastVerifiedRaw);
      if (Number.isNaN(timestamp)) {
        throw new ValidationError("Evidence last_verified must be an ISO8601 timestamp.", [
          {
            code: "demo_availability.evidence.last_verified",
            message: "Evidence item " + (index + 1) + " has an invalid last_verified timestamp.",
            path: `demo_availability.evidence[${index}].last_verified`,
          },
        ]);
      }

      return {
        summary,
        source,
        permalink,
        last_verified: new Date(timestamp).toISOString(),
      };
    });

  if (sanitisedEvidence.length === 0) {
    throw new ValidationError("Provide at least one piece of evidence for demo availability.", [
      {
        code: "demo_availability.evidence.count",
        message: "Include one or more evidence entries describing the demo availability.",
        path: "demo_availability.evidence",
      },
    ]);
  }

  sanitised.evidence = sanitisedEvidence;
  data.demo_availability = sanitised;
}

function ensureRedditSentiment(
  data: Record<string, unknown>,
) {
  const sentiment = data.sentiment;
  if (!sentiment || typeof sentiment !== "object" || Array.isArray(sentiment)) {
    throw new ValidationError("Sentiment section is missing from the analysis response.", [
      { code: "sentiment.missing", message: "Sentiment block must be present.", path: "sentiment" },
    ]);
  }

  const sentimentRecord = sentiment as Record<string, unknown>;
  const platforms = sentimentRecord.platforms;
  if (!Array.isArray(platforms) || !platforms.some((platform) => typeof platform === "string" && platform.toLowerCase() === "reddit")) {
    throw new ValidationError("Sentiment section must reference Reddit data.", [
      { code: "sentiment.platforms", message: "Platforms must include Reddit.", path: "sentiment.platforms" },
    ]);
  }

  const ensureQuotes = (
    quotes: unknown,
    polarity: "positive" | "negative",
  ) => {
    if (!Array.isArray(quotes)) {
      throw new ValidationError(`Sentiment ${polarity} quotes must be an array.`, [
        { code: `sentiment.${polarity}.type`, message: "Quotes must be provided as an array.", path: `sentiment.${polarity}` },
      ]);
    }

    const sanitised = quotes.filter((item) => item && typeof item === "object")
      .map((item) => {
        const record = item as Record<string, unknown>;
        return {
          quote: typeof record.quote === "string" ? record.quote.trim() : "",
          permalink: typeof record.permalink === "string" ? record.permalink.trim() : "",
        };
      })
      .filter((item) => item.quote.length > 0 && item.permalink.length > 0);

    if (sanitised.length < 2) {
      throw new ValidationError(`Sentiment ${polarity} quotes must include at least two entries with quotes and permalinks.`, [
        { code: `sentiment.${polarity}.count`, message: "Provide a minimum of two Reddit quotes with permalinks.", path: `sentiment.${polarity}` },
      ]);
    }
  };

  ensureQuotes(sentimentRecord.positive, "positive");
  ensureQuotes(sentimentRecord.negative, "negative");
}

function redactBannedDomains(
  data: Record<string, unknown>,
  violations: ValidationViolation[],
) {
  const isBanned = (input: unknown): boolean => {
    if (typeof input !== "string" || input.trim().length === 0) return false;
    try {
      const url = new URL(input);
      return BANNED_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`));
    } catch (_err) {
      return false;
    }
  };

  const redact = (path: string, container: Record<string, unknown>, key: string) => {
    container[key] = "[REDACTED]";
    violations.push({
      code: "content.redacted",
      message: "Removed disallowed URL reference.",
      path,
      severity: "warning",
    });
  };

  const sources = data.sources;
  if (Array.isArray(sources)) {
    sources.forEach((source, index) => {
      if (!source || typeof source !== "object") return;
      const sourceRecord = source as Record<string, unknown>;
      if (isBanned(sourceRecord.url)) {
        redact(`sources[${index}].url`, sourceRecord, "url");
      }
    });
  }

  const sentiment = data.sentiment;
  if (sentiment && typeof sentiment === "object" && !Array.isArray(sentiment)) {
    const sentimentRecord = sentiment as Record<string, unknown>;
    const reviewQuotes = (polarity: "positive" | "negative") => {
      const quotes = sentimentRecord[polarity];
      if (!Array.isArray(quotes)) return;
      quotes.forEach((quote, index) => {
        if (!quote || typeof quote !== "object") return;
        const quoteRecord = quote as Record<string, unknown>;
        if (isBanned(quoteRecord.permalink)) {
          redact(`sentiment.${polarity}[${index}].permalink`, quoteRecord, "permalink");
        }
      });
    };

    reviewQuotes("positive");
    reviewQuotes("negative");
  }
}

export interface ValidationResult<TData> {
  data: TData;
  violations: ValidationViolation[];
}

export function validateAndSanitizeC1Response<TData = Record<string, unknown>>(
  input: TData,
): ValidationResult<TData> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError("Analysis response must be a JSON object.", [
      { code: "structure.invalid", message: "Expected a top-level JSON object.", path: "" },
    ]);
  }

  const data = cloneData(input) as Record<string, unknown>;
  const violations: ValidationViolation[] = [];

  const reordered = enforceSectionOrder(data, violations);
  ensureChartThemes(reordered, violations);
  ensureDemoAvailability(reordered);
  ensureRedditSentiment(reordered);
  redactBannedDomains(reordered, violations);

  return {
    data: reordered as TData,
    violations,
  };
}
