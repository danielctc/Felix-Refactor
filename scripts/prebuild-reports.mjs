#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { performance } from "node:perf_hooks";

import { createClient } from "@supabase/supabase-js";

const log = (...args) => console.log("[prebuild]", ...args);
const warn = (...args) => console.warn("[prebuild]", ...args);
const error = (...args) => console.error("[prebuild]", ...args);

const DEFAULT_CONFIG_PATH = path.resolve(process.cwd(), "config/prebuild-reports.json");

const argvConfigFlagIndex = process.argv.findIndex((arg) => arg === "--config");
const configPath =
  argvConfigFlagIndex !== -1 && process.argv[argvConfigFlagIndex + 1]
    ? path.resolve(process.cwd(), process.argv[argvConfigFlagIndex + 1])
    : DEFAULT_CONFIG_PATH;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const resolveConfig = () => {
  if (!fs.existsSync(configPath)) {
    warn(`Config file not found at ${configPath}. Nothing to prebuild.`);
    return [];
  }

  try {
    const raw = fs.readFileSync(configPath, "utf8");
    const parsed = JSON.parse(raw);
    
    // Support both array of strings and array of objects
    if (Array.isArray(parsed)) {
      return parsed.map(item => {
        if (typeof item === 'string') {
          return { slug: item };
        }
        return item;
      });
    }
    
    throw new Error("Config must be an array of slug strings or config objects.");
  } catch (err) {
    error("Unable to parse config file", err);
    return [];
  }
};

const fetchReportBySlug = async (slug) => {
  const { data, error: fetchError } = await supabase
    .from("report")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (fetchError) {
    throw fetchError;
  }

  return data;
};

const fetchContextBundles = async (bundleIds = []) => {
  if (!bundleIds || bundleIds.length === 0) {
    return [];
  }

  const { data, error: fetchError } = await supabase
    .from("report_context_bundle")
    .select("*")
    .in("id", bundleIds);

  if (fetchError) {
    throw fetchError;
  }

  return data ?? [];
};

const buildContextPayload = (bundles) =>
  bundles.map((bundle) => ({
    id: bundle.id,
    title: bundle.title,
    source_url: bundle.source_url,
    excerpt: bundle.excerpt,
    captured_at: bundle.captured_at,
    tags: bundle.tags,
    metadata: bundle.metadata,
  }));

const deriveSystemPrompt = (briefPayload, fallbackPrompt) => {
  if (!briefPayload || typeof briefPayload !== "object") return fallbackPrompt;
  const candidate = briefPayload.systemPromptOverride ?? briefPayload.system_prompt_override;
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate;
  }
  return fallbackPrompt;
};

const getComparisonWeights = (brief) => {
  const weights = brief?.comparisonWeights ?? brief?.payload?.comparisonWeights;
  if (!weights || typeof weights !== "object") return undefined;
  return weights;
};

const getSentimentOptions = (brief) => {
  const sentiment = brief?.sentimentOptions ?? brief?.payload?.sentimentOptions;
  if (!sentiment || typeof sentiment !== "object") return undefined;
  return sentiment;
};

const insertAnalyticsEvent = async ({ slug, cached, durationMs }) => {
  const PREBUILD_USER_ID = process.env.PREBUILD_USER_ID;
  if (!PREBUILD_USER_ID) {
    return;
  }

  await supabase.from("analytics_event").insert({
    event: "report.prebuild",
    user_id: PREBUILD_USER_ID,
    report_slug: slug,
    vendor: "cli",
    meta: { cached, duration_ms: durationMs },
  });
};

const invokeBuild = async (slug, config = {}) => {
  const report = await fetchReportBySlug(slug);
  if (!report) {
    warn(`No report found for slug ${slug}. Skipping.`);
    return { slug, skipped: true };
  }

  const brief = report.brief ?? {};
  const payloadPreview = typeof brief === "object" ? brief.payload ?? {} : {};
  const subject = (payloadPreview.subject ?? report.subject ?? "").trim();

  if (!subject) {
    warn(`Report ${slug} is missing a subject. Skipping prebuild.`);
    return { slug, skipped: true };
  }

  const bundleIds = Array.isArray(report.context_bundle_ids)
    ? report.context_bundle_ids
    : Array.isArray(brief?.contextBundleIds)
      ? brief.contextBundleIds
      : [];

  const bundles = await fetchContextBundles(bundleIds);
  const context = buildContextPayload(bundles);

  const body = {
    slug,
    subject,
  };

  if (report.report_type) {
    body.report_type = report.report_type;
  }

  const systemPrompt = deriveSystemPrompt(payloadPreview, undefined);
  if (systemPrompt) {
    body.system_prompt_override = systemPrompt;
  }

  if (context.length > 0) {
    body.context = context;
  }

  const comparisonWeights = getComparisonWeights(brief);
  if (comparisonWeights) {
    body.comparison_weights = comparisonWeights;
  }

  const sentimentOptions = getSentimentOptions(brief);
  if (sentimentOptions) {
    body.sentiment_options = sentimentOptions;
  }

  // PHASE 4: Enhanced prebuild with tool enrichment and maximum detail
  if (config.detail_level) {
    body.detail_level = config.detail_level;
  }

  if (config.customization) {
    body.customization = config.customization;
  }

  if (config.theme_mode) {
    body.theme_mode = config.theme_mode;
  }

  if (config.included_sections) {
    body.included_sections = config.included_sections;
  }

  log(`Building ${slug} with detail_level: ${body.detail_level || 'balanced'}, tool enrichment enabled`);

  const startedAt = performance.now();
  const { data, error: invokeError } = await supabase.functions.invoke("build", { body });
  const durationMs = Math.round(performance.now() - startedAt);

  if (invokeError) {
    throw invokeError;
  }

  const cached = Boolean(data?.cached);
  await insertAnalyticsEvent({ slug, cached, durationMs });

  return { slug, cached, durationMs };
};

const main = async () => {
  const configs = resolveConfig();
  if (configs.length === 0) {
    log("No slugs configured. Exiting.");
    return;
  }

  log(`Prebuilding ${configs.length} report${configs.length === 1 ? "" : "s"}...`);

  for (const config of configs) {
    const slug = config.slug;
    try {
      const result = await invokeBuild(slug, config);
      if (result.skipped) {
        warn(`Skipped ${slug}`);
      } else {
        log(
          `✅ ${slug} → ${result.cached ? "cache hit" : "refreshed"} in ${result.durationMs}ms`,
        );
      }
    } catch (err) {
      error(`❌ Failed to prebuild ${slug}`, err);
    }
  }

  log("🎉 Prebuild complete.");
};

main().catch((err) => {
  error("Prebuild run failed", err);
  process.exit(1);
});
