// @ts-nocheck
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

export interface C1ValidationOptions {
  expectedOwnedLinkCount?: number;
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

function normaliseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function ensureSecurityBlocks(
  data: Record<string, unknown>,
  violations: ValidationViolation[],
  options: C1ValidationOptions = {},
) {
  const risk = data.risk_and_remedy;
  if (!risk || typeof risk !== "object" || Array.isArray(risk)) {
    throw new ValidationError("Risk and remedy section must be provided.", [
      { code: "risk_and_remedy.missing", message: "risk_and_remedy block is required.", path: "risk_and_remedy" },
    ]);
  }

  const riskRecord = risk as Record<string, unknown>;
  const expectedOwnedLinks = options.expectedOwnedLinkCount ?? 0;

  const kevCve = riskRecord.kev_cve;
  if (!kevCve || typeof kevCve !== "object" || Array.isArray(kevCve)) {
    throw new ValidationError("risk_and_remedy.kev_cve must be an object.", [
      { code: "risk_and_remedy.kev_cve.missing", message: "Provide KEV/CVE summary fields.", path: "risk_and_remedy.kev_cve" },
    ]);
  }

  const kevRecord = kevCve as Record<string, unknown>;
  const sanitisedKev: Record<string, unknown> = {};
  let kevDataPresent = false;

  const assignIfNumber = (key: string, targetKey: string) => {
    const value = normaliseNumber(kevRecord[key]);
    if (value !== null) {
      sanitisedKev[targetKey] = value;
      kevDataPresent = true;
    }
  };

  assignIfNumber("kev_total", "kev_total");
  assignIfNumber("kev_total?", "kev_total");
  assignIfNumber("kevTotal", "kev_total");
  assignIfNumber("kev_open", "kev_open");
  assignIfNumber("kevOpen", "kev_open");
  assignIfNumber("open_kev", "kev_open");
  assignIfNumber("kev_closed", "kev_closed");
  assignIfNumber("kevClosed", "kev_closed");
  assignIfNumber("cve_total", "cve_total");
  assignIfNumber("cveTotal", "cve_total");
  assignIfNumber("cve_count", "cve_total");

  if (Array.isArray(kevRecord.items)) {
    const items = (kevRecord.items as unknown[])
      .map((item, index) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          violations.push({
            code: "risk_and_remedy.kev_cve.items.invalid",
            message: "Invalid KEV/CVE item entry removed.",
            path: `risk_and_remedy.kev_cve.items[${index}]`,
            severity: "warning",
          });
          return null;
        }

        const record = item as Record<string, unknown>;
        const id = typeof record.id === "string" ? record.id.trim() : "";
        const status = typeof record.status === "string" ? record.status.trim() : "";
        if (!id) {
          violations.push({
            code: "risk_and_remedy.kev_cve.items.id",
            message: "KEV/CVE items must include an identifier.",
            path: `risk_and_remedy.kev_cve.items[${index}]`,
            severity: "warning",
          });
          return null;
        }

        const result: Record<string, unknown> = { id };
        if (typeof record.kev === "boolean") {
          result.kev = record.kev;
        }
        if (status) {
          result.status = status;
        }
        if (typeof record.note === "string" && record.note.trim().length > 0) {
          result.note = record.note.trim();
        }
        if (typeof record.source_id === "string" && record.source_id.trim().length > 0) {
          result.source_id = record.source_id.trim();
        }

        kevDataPresent = true;
        return result;
      })
      .filter((item): item is Record<string, unknown> => item !== null);

    sanitisedKev.items = items;
  }

  if (!kevDataPresent) {
    throw new ValidationError("risk_and_remedy.kev_cve must include numeric metrics or item detail.", [
      { code: "risk_and_remedy.kev_cve.empty", message: "Include KEV/CVE totals or itemised detail.", path: "risk_and_remedy.kev_cve" },
    ]);
  }

  riskRecord.kev_cve = sanitisedKev;

  const responseMetrics = riskRecord.response_metrics;
  if (!responseMetrics || typeof responseMetrics !== "object" || Array.isArray(responseMetrics)) {
    throw new ValidationError("risk_and_remedy.response_metrics must be an object.", [
      { code: "risk_and_remedy.response_metrics.missing", message: "Provide MTTR metrics.", path: "risk_and_remedy.response_metrics" },
    ]);
  }

  const responseRecord = responseMetrics as Record<string, unknown>;
  const mttrHours = normaliseNumber(responseRecord.mttr_hours ?? responseRecord.mttrHours);
  const mttrDays = normaliseNumber(responseRecord.mttr_days ?? responseRecord.mttrDays);

  if (mttrHours === null && mttrDays === null) {
    throw new ValidationError("risk_and_remedy.response_metrics must include mttr_hours or mttr_days.", [
      { code: "risk_and_remedy.response_metrics.empty", message: "Include MTTR metrics in hours or days.", path: "risk_and_remedy.response_metrics" },
    ]);
  }

  if (mttrHours !== null) {
    responseRecord.mttr_hours = mttrHours;
  }
  if (mttrDays !== null) {
    responseRecord.mttr_days = mttrDays;
  }

  if (typeof responseRecord.note === "string" && responseRecord.note.trim().length === 0) {
    delete responseRecord.note;
  }

  const requireOwnedLinks = expectedOwnedLinks > 0;
  const ownedLinks = riskRecord.owned_links;

  const sanitiseOwnedLinks = (
    entries: unknown[],
  ): Array<{ url: string; label?: string; source_id?: string }> => {
    const ownedArray: Array<{ url: string; label?: string; source_id?: string }> = [];

    entries.forEach((entry, index) => {
      if (typeof entry === "string") {
        const url = entry.trim();
        if (url.length > 0) {
          ownedArray.push({ url });
        }
        return;
      }

      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        violations.push({
          code: "risk_and_remedy.owned_links.invalid",
          message: "Invalid owned link entry removed.",
          path: `risk_and_remedy.owned_links[${index}]`,
          severity: "warning",
        });
        return;
      }

      const record = entry as Record<string, unknown>;
      const url = typeof record.url === "string" ? record.url.trim() : "";
      if (!url) {
        violations.push({
          code: "risk_and_remedy.owned_links.url",
          message: "Owned links must include a URL.",
          path: `risk_and_remedy.owned_links[${index}]`,
          severity: "warning",
        });
        return;
      }

      const ownedRecord: { url: string; label?: string; source_id?: string } = { url };
      if (typeof record.label === "string" && record.label.trim().length > 0) {
        ownedRecord.label = record.label.trim();
      }
      if (typeof record.source_id === "string" && record.source_id.trim().length > 0) {
        ownedRecord.source_id = record.source_id.trim();
      }

      ownedArray.push(ownedRecord);
    });

    return ownedArray;
  };

  if (!requireOwnedLinks) {
    if (ownedLinks === undefined || ownedLinks === null) {
      delete riskRecord.owned_links;
      return;
    }

    if (!Array.isArray(ownedLinks)) {
      violations.push({
        code: "risk_and_remedy.owned_links.type",
        message: "Owned links were discarded because they were not provided as an array.",
        path: "risk_and_remedy.owned_links",
        severity: "warning",
      });
      delete riskRecord.owned_links;
      return;
    }

    const optionalOwnedLinks = sanitiseOwnedLinks(ownedLinks as unknown[]);
    if (optionalOwnedLinks.length === 0) {
      delete riskRecord.owned_links;
      return;
    }

    riskRecord.owned_links = optionalOwnedLinks;
    return;
  }

  if (ownedLinks === undefined || ownedLinks === null) {
    throw new ValidationError("risk_and_remedy.owned_links must surface Lovable-owned evidence when provided in context.", [
      { code: "risk_and_remedy.owned_links.missing", message: "Context included Lovable-owned sources that must be cited.", path: "risk_and_remedy.owned_links" },
    ]);
  }

  if (!Array.isArray(ownedLinks)) {
    throw new ValidationError("risk_and_remedy.owned_links must be returned as an array of Lovable URLs when context includes owned sources.", [
      { code: "risk_and_remedy.owned_links.type", message: "Provide owned Lovable URLs as an array when evidence exists.", path: "risk_and_remedy.owned_links" },
    ]);
  }

  const ownedArray = sanitiseOwnedLinks(ownedLinks as unknown[]);

  if (ownedArray.length === 0) {
    throw new ValidationError("risk_and_remedy.owned_links must surface Lovable-owned evidence when provided in context.", [
      { code: "risk_and_remedy.owned_links.empty", message: "Context included Lovable-owned sources that must be cited.", path: "risk_and_remedy.owned_links" },
    ]);
  }

  riskRecord.owned_links = ownedArray;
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
  options: C1ValidationOptions = {},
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
  ensureSecurityBlocks(reordered, violations, options);
  redactBannedDomains(reordered, violations);

  return {
    data: reordered as TData,
    violations,
  };
}
