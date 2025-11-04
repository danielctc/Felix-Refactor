import { describe, expect, it } from "vitest";

import {
  BANNED_DOMAINS,
  validateAndSanitizeC1Response,
  ValidationError,
} from "../validators.ts";

describe("validateAndSanitizeC1Response", () => {
  const baseSentiment = {
    lookback_days: 90,
    platforms: ["Reddit"],
    positive: [
      { quote: "Solid experience", permalink: "https://reddit.com/r/example1" },
      { quote: "Works well", permalink: "https://reddit.com/r/example2" },
    ],
    negative: [
      { quote: "Needs improvement", permalink: "https://reddit.com/r/example3" },
      { quote: "Challenging setup", permalink: "https://reddit.com/r/example4" },
    ],
  };

  const baseRisk = {
    kev_cve: { kev_total: 1 },
    response_metrics: { mttr_hours: 24 },
  };

  it("normalises sections, assigns chart theme, and redacts banned domains", () => {
    const payload = {
      sentiment: { ...baseSentiment },
      sources: [
        { id: "ctx_1", title: "Example", url: `https://${BANNED_DOMAINS[0]}/post` },
      ],
      adoption_and_demand: {
        charts: [
          {
            id: "trend",
            type: "line",
            title: "Usage",
            x_axis: "month",
            series: [],
          },
        ],
      },
      risk_and_remedy: { ...baseRisk },
      title: "Sample Report",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
    };

    const { data, violations } = validateAndSanitizeC1Response(payload);

    expect(Object.keys(data).slice(0, 4)).toEqual([
      "title",
      "type",
      "as_of",
      "hero",
    ]);
    expect(
      (data.adoption_and_demand as any)?.charts?.[0]?.theme,
    ).toBe("default");
    expect((data.sources as any)[0].url).toBe("[REDACTED]");
    expect(violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "section.order" }),
        expect.objectContaining({ code: "charts.theme" }),
        expect.objectContaining({ code: "content.redacted" }),
      ]),
    );
  });

  it("returns without violations for compliant data", () => {
    const payload = {
      title: "Compliant Report",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      cta: {
        image: { url: "{{HERO_IMAGE_URL}}", alt: "" },
        button: { label: "Sign in", href: "{{LOGIN_URL}}" },
        note: "Test",
      },
      kpis: [],
      learn: {},
      adoption_and_demand: {
        charts: [
          {
            id: "trend",
            type: "line",
            title: "Usage",
            x_axis: "month",
            series: [],
            theme: "default",
          },
        ],
      },
      risk_and_remedy: { ...baseRisk },
      deployments: [],
      value_levers: [],
      costs: {},
      skills: {},
      sentiment: { ...baseSentiment },
      tools_and_alternatives: {},
      partners: [],
      pilot_or_eval_plan: {},
      actions_next_30d: [],
      charts: [],
      sources: [],
      needs_more_context: false,
      missing_topics: [],
      disclaimer: "Guide only.",
    };

    const { violations } = validateAndSanitizeC1Response(payload);

    expect(violations).toHaveLength(0);
  });

  it("throws when Reddit sentiment does not include enough quotes", () => {
    const payload = {
      title: "Incomplete Sentiment",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      cta: {
        image: { url: "{{HERO_IMAGE_URL}}", alt: "" },
        button: { label: "Sign in", href: "{{LOGIN_URL}}" },
        note: "Test",
      },
      kpis: [],
      learn: {},
      adoption_and_demand: { charts: [] },
      risk_and_remedy: { ...baseRisk },
      deployments: [],
      value_levers: [],
      costs: {},
      skills: {},
      sentiment: {
        lookback_days: 90,
        platforms: ["Reddit"],
        positive: [
          { quote: "Solid experience", permalink: "https://reddit.com/r/example1" },
        ],
        negative: [
          { quote: "Needs improvement", permalink: "https://reddit.com/r/example3" },
          { quote: "Challenging setup", permalink: "https://reddit.com/r/example4" },
        ],
      },
      tools_and_alternatives: {},
      partners: [],
      pilot_or_eval_plan: {},
      actions_next_30d: [],
      charts: [],
      sources: [],
      needs_more_context: false,
      missing_topics: [],
      disclaimer: "Guide only.",
    };

    expect(() => validateAndSanitizeC1Response(payload)).toThrowError(ValidationError);
  });

  it("allows owned links to be omitted when no Lovable sources exist", () => {
    const payload = {
      title: "No owned links",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      cta: {
        image: { url: "{{HERO_IMAGE_URL}}", alt: "" },
        button: { label: "Sign in", href: "{{LOGIN_URL}}" },
        note: "Test",
      },
      kpis: [],
      learn: {},
      adoption_and_demand: { charts: [] },
      risk_and_remedy: { ...baseRisk },
      deployments: [],
      value_levers: [],
      costs: {},
      skills: {},
      sentiment: { ...baseSentiment },
      tools_and_alternatives: {},
      partners: [],
      pilot_or_eval_plan: {},
      actions_next_30d: [],
      charts: [],
      sources: [],
      needs_more_context: false,
      missing_topics: [],
      disclaimer: "Guide only.",
    };

    const { data, violations } = validateAndSanitizeC1Response(payload, { expectedOwnedLinkCount: 0 });

    expect(violations).toHaveLength(0);
    expect((data as any).risk_and_remedy.owned_links).toBeUndefined();
  });

  it("allows an empty owned links array when no Lovable sources exist", () => {
    const payload = {
      title: "Empty owned links",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      cta: {
        image: { url: "{{HERO_IMAGE_URL}}", alt: "" },
        button: { label: "Sign in", href: "{{LOGIN_URL}}" },
        note: "Test",
      },
      kpis: [],
      learn: {},
      adoption_and_demand: { charts: [] },
      risk_and_remedy: { ...baseRisk, owned_links: [] },
      deployments: [],
      value_levers: [],
      costs: {},
      skills: {},
      sentiment: { ...baseSentiment },
      tools_and_alternatives: {},
      partners: [],
      pilot_or_eval_plan: {},
      actions_next_30d: [],
      charts: [],
      sources: [],
      needs_more_context: false,
      missing_topics: [],
      disclaimer: "Guide only.",
    };

    const { data, violations } = validateAndSanitizeC1Response(payload, { expectedOwnedLinkCount: 0 });

    expect(violations).toHaveLength(0);
    expect((data as any).risk_and_remedy.owned_links).toBeUndefined();
  });

  it("throws when Lovable sources exist but owned links are missing", () => {
    const payload = {
      title: "Missing owned links",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      cta: {
        image: { url: "{{HERO_IMAGE_URL}}", alt: "" },
        button: { label: "Sign in", href: "{{LOGIN_URL}}" },
        note: "Test",
      },
      kpis: [],
      learn: {},
      adoption_and_demand: { charts: [] },
      risk_and_remedy: { ...baseRisk },
      deployments: [],
      value_levers: [],
      costs: {},
      skills: {},
      sentiment: { ...baseSentiment },
      tools_and_alternatives: {},
      partners: [],
      pilot_or_eval_plan: {},
      actions_next_30d: [],
      charts: [],
      sources: [],
      needs_more_context: false,
      missing_topics: [],
      disclaimer: "Guide only.",
    };

    expect(() =>
      validateAndSanitizeC1Response(payload, { expectedOwnedLinkCount: 2 })
    ).toThrowError(ValidationError);
  });
});
