import { describe, expect, it } from "vitest";

import {
  BANNED_DOMAINS,
  validateAndSanitizeC1Response,
  ValidationError,
} from "../validators.ts";

describe("validateAndSanitizeC1Response", () => {
  const baseRisk = {
    kev_cve: {
      kev_total: 3,
      kev_open: 1,
      cve_total: 5,
      items: [
        {
          id: "CVE-2023-1234",
          kev: true,
          status: "mitigated",
          note: "Patched within 24 hours",
          source_id: "lovable/security-advisory",
        },
      ],
    },
    response_metrics: {
      mttr_hours: 24,
      note: "Median MTTR across the last quarter",
    },
    highlights: [
      {
        summary: "Most critical vulnerabilities patched within a day.",
        permalink: "https://example.com/risk/highlight",
      },
    ],
  } as const;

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
    kev_cve: {
      kev_total: 12,
      kev_open: 3,
      kev_closed: 9,
      cve_total: 20,
      items: [
        {
          id: "CVE-2024-1234",
          kev: true,
          status: "open",
          note: "Patch in progress",
          source_id: "ctx_1",
        },
      ],
    },
    response_metrics: {
      mttr_hours: 36,
      mttr_days: 1.5,
      last_update: "2024-01-01T00:00:00Z",
      note: "Improving response cadence",
    },
    owned_links: [
      {
        url: "https://comparethecloud.net/security-update",
        label: "Security update",
        source_id: "ctx_2",
      },
    ],
    highlights: [
      {
        id: "highlight-1",
        severity: "high",
        note: "Critical vulnerability mitigated",
        status: "resolved",
        source_id: "ctx_3",
      },
    ],
    policy: {
      kev_mttr_days: 7,
    },
    checks: {
      open_kev: 1,
    },
  } as const;

  const baseDemoAvailability = {
    available: true,
    format: "live sandbox",
    access_steps: "Book via partner portal within 48 hours.",
    contact: "Partner success team",
    evidence: [
      {
        summary: "Sandbox confirmed in latest release notes.",
        source: "Lovable Cloud Docs",
        permalink: "https://example.com/docs/sandbox",
        last_verified: "2024-01-01T00:00:00Z",
      },
    ],
  } as const;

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
      demo_availability: { ...baseDemoAvailability },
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
    expect((data.demo_availability as any).available).toBe(true);
    expect((data.demo_availability as any).evidence[0].last_verified).toBe("2024-01-01T00:00:00.000Z");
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
      demo_availability: { ...baseDemoAvailability },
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
      demo_availability: { ...baseDemoAvailability },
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

  it("throws when demo availability is missing", () => {
    const payload = {
      title: "Missing demo block",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      sentiment: { ...baseSentiment },
    };

    expect(() => validateAndSanitizeC1Response(payload)).toThrowError(ValidationError);
  });

  it("throws when demo availability evidence is incomplete", () => {
    const payload = {
      title: "Incomplete evidence",
      type: "comparison",
      as_of: "2024-01-01T00:00:00Z",
      hero: { summary: "Summary", status: "on_track", data_mode: "light" },
      sentiment: { ...baseSentiment },
      demo_availability: {
        available: false,
        access_steps: "Contact sales",
        evidence: [
          {
            summary: "Missing fields",
            source: "", // trimmed to empty triggers validation error
            permalink: "https://example.com/demo",
            last_verified: "2024-01-01",
          },
        ],
      },
    };

    expect(() => validateAndSanitizeC1Response(payload)).toThrowError(ValidationError);
  });
});
