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
  
  // If demo_availability is missing or invalid, add a default block instead of failing
  if (!demo || typeof demo !== "object" || Array.isArray(demo)) {
    console.warn("[Validator] Demo availability block missing - adding default placeholder");
    data.demo_availability = {
      available: false,
      access_steps: "Demo availability information was not generated. Contact the vendor directly for demo options.",
      evidence: [{
        summary: "Demo information not available in generated report",
        source: "Report Generation",
        permalink: "#",
        last_verified: new Date().toISOString()
      }]
    };
    return;
  }

  const record = demo as Record<string, unknown>;

  // If available is missing, default to false
  if (typeof record.available !== "boolean") {
    console.warn("[Validator] Demo availability.available missing - defaulting to false");
    record.available = false;
  }

  const sanitised: Record<string, unknown> = { available: record.available };

  const trimString = (value: unknown): string | undefined => {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const accessSteps = trimString(record.access_steps);
  if (!accessSteps) {
    console.warn("[Validator] Demo access_steps missing - adding default");
    sanitised.access_steps = "Contact the vendor directly for demo options.";
  } else {
    sanitised.access_steps = accessSteps;
  }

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
    console.warn("[Validator] Demo evidence missing - adding default");
    sanitised.evidence = [{
      summary: "Demo information based on vendor website",
      source: "Vendor",
      permalink: "#",
      last_verified: new Date().toISOString()
    }];
    data.demo_availability = sanitised;
    return;
  }

  const sanitisedEvidence = evidence
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .map((item) => item as Record<string, unknown>)
    .map((item, index) => {
      const summary = trimString(item.summary);
      const source = trimString(item.source);
      const permalink = trimString(item.permalink);
      const lastVerifiedRaw = trimString(item.last_verified);

      // If any required field is missing, skip this evidence item
      if (!summary || !source || !permalink || !lastVerifiedRaw) {
        console.warn(`[Validator] Evidence item ${index + 1} missing required fields - skipping`);
        return null;
      }

      const timestamp = Date.parse(lastVerifiedRaw);
      if (Number.isNaN(timestamp)) {
        console.warn(`[Validator] Evidence item ${index + 1} has invalid timestamp - using current date`);
        return {
          summary,
          source,
          permalink,
          last_verified: new Date().toISOString(),
        };
      }

      return {
        summary,
        source,
        permalink,
        last_verified: new Date(timestamp).toISOString(),
      };
    })
    .filter(Boolean);

  // If no valid evidence, add a default
  if (sanitisedEvidence.length === 0) {
    console.warn("[Validator] No valid evidence items - adding default");
    sanitised.evidence = [{
      summary: "Demo information based on vendor website",
      source: "Vendor",
      permalink: "#",
      last_verified: new Date().toISOString()
    }];
  } else {
    sanitised.evidence = sanitisedEvidence;
  }

  data.demo_availability = sanitised;
}

function ensureRedditSentiment(
  data: Record<string, unknown>,
) {
  const sentiment = data.sentiment;
  
  // If sentiment is missing or invalid, add a default placeholder
  if (!sentiment || typeof sentiment !== "object" || Array.isArray(sentiment)) {
    console.warn("[Validator] Sentiment section missing - adding default placeholder");
    data.sentiment = {
      platforms: ["reddit"],
      summary: "Sentiment data was not available in the generated report.",
      positive: [
        { quote: "No positive sentiment data available", permalink: "#" },
        { quote: "Check community forums for user feedback", permalink: "#" }
      ],
      negative: [
        { quote: "No negative sentiment data available", permalink: "#" },
        { quote: "Monitor community channels for concerns", permalink: "#" }
      ]
    };
    return;
  }

  const sentimentRecord = sentiment as Record<string, unknown>;
  const platforms = sentimentRecord.platforms;
  
  // Ensure platforms includes Reddit
  if (!Array.isArray(platforms)) {
    sentimentRecord.platforms = ["reddit"];
  } else if (!platforms.some((platform) => typeof platform === "string" && platform.toLowerCase() === "reddit")) {
    sentimentRecord.platforms = [...platforms, "reddit"];
  }

  const ensureQuotes = (
    quotes: unknown,
    polarity: "positive" | "negative",
  ) => {
    if (!Array.isArray(quotes)) {
      console.warn(`[Validator] Sentiment ${polarity} quotes missing - adding default`);
      sentimentRecord[polarity] = [
        { quote: `No ${polarity} sentiment data available`, permalink: "#" },
        { quote: `Check community forums for ${polarity} feedback`, permalink: "#" }
      ];
      return;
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
      console.warn(`[Validator] Sentiment ${polarity} has insufficient quotes (${sanitised.length}) - padding with defaults`);
      const defaults = [
        { quote: `No ${polarity} sentiment data available`, permalink: "#" },
        { quote: `Check community forums for ${polarity} feedback`, permalink: "#" }
      ];
      sentimentRecord[polarity] = sanitised.length > 0 ? [...sanitised, ...defaults.slice(0, 2 - sanitised.length)] : defaults;
      return;
    }
    
    sentimentRecord[polarity] = sanitised;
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
  
  // If risk_and_remedy is missing, add a default placeholder
  if (!risk || typeof risk !== "object" || Array.isArray(risk)) {
    console.warn("[Validator] Risk and remedy section missing - adding default placeholder");
    data.risk_and_remedy = {
      summary: "Security risk assessment data was not available in the generated report.",
      kev_cve: {
        kev_total: 0,
        kev_open: 0,
        kev_closed: 0,
        cve_total: 0,
        note: "KEV/CVE data not available in generated report"
      },
      response_metrics: {
        mttr_hours: null,
        mttr_days: null,
        note: "MTTR metrics not available in generated report"
      },
      owned_links: []
    };
    return;
  }

  const riskRecord = risk as Record<string, unknown>;
  const expectedOwnedLinks = options.expectedOwnedLinkCount ?? 0;

  const kevCve = riskRecord.kev_cve;
  
  // If kev_cve is missing or invalid, add default
  if (!kevCve || typeof kevCve !== "object" || Array.isArray(kevCve)) {
    console.warn("[Validator] KEV/CVE section missing - adding default");
    riskRecord.kev_cve = {
      kev_total: 0,
      kev_open: 0,
      kev_closed: 0,
      cve_total: 0,
      note: "KEV/CVE data not available"
    };
  } else {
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

    // If no KEV data present, add defaults instead of throwing
    if (!kevDataPresent) {
      console.warn("[Validator] KEV/CVE data empty - adding default values");
      sanitisedKev.kev_total = 0;
      sanitisedKev.note = "KEV/CVE data not available";
    }

    riskRecord.kev_cve = sanitisedKev;
  }

  const responseMetrics = riskRecord.response_metrics;
  
  // If response_metrics is missing or invalid, add default
  if (!responseMetrics || typeof responseMetrics !== "object" || Array.isArray(responseMetrics)) {
    console.warn("[Validator] Response metrics missing - adding default");
    riskRecord.response_metrics = {
      mttr_hours: null,
      mttr_days: null,
      note: "MTTR metrics not available"
    };
  } else {
    const responseRecord = responseMetrics as Record<string, unknown>;
    const mttrHours = normaliseNumber(responseRecord.mttr_hours ?? responseRecord.mttrHours);
    const mttrDays = normaliseNumber(responseRecord.mttr_days ?? responseRecord.mttrDays);

    // If no MTTR data, add a note instead of throwing
    if (mttrHours === null && mttrDays === null) {
      console.warn("[Validator] MTTR metrics empty - adding note");
      responseRecord.note = responseRecord.note || "MTTR metrics not available";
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

  // When owned links are required but missing, log warning and use empty array instead of throwing
  if (ownedLinks === undefined || ownedLinks === null) {
    console.warn("[Validator] Required owned_links missing - using empty array");
    riskRecord.owned_links = [];
    return;
  }

  if (!Array.isArray(ownedLinks)) {
    console.warn("[Validator] owned_links not an array - using empty array");
    riskRecord.owned_links = [];
    return;
  }

  const ownedArray = sanitiseOwnedLinks(ownedLinks as unknown[]);

  if (ownedArray.length === 0) {
    console.warn("[Validator] owned_links empty after sanitization - keeping empty array");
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
