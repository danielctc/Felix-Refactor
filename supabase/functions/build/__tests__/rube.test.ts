import { describe, expect, it } from "vitest";

import {
  normaliseRubeInsights,
  resolveRubeFunctionUrl,
  shouldUseRubeInsights,
} from "../rube";

describe("normaliseRubeInsights", () => {
  const fallbackTimestamp = "2024-01-01T00:00:00.000Z";

  it("normalises heterogeneous insight envelopes", () => {
    const raw = {
      data: {
        insights: [
          {
            id: "keep-me",
            title: "First Insight",
            excerpt: "Existing excerpt",
            source_url: "https://example.com/first",
            captured_at: "2024-02-01T12:00:00.000Z",
            tags: ["observability", "rube"],
          },
          {
            title: "Second",
            summary: "Has summary only",
            url: "http://example.com/second",
            topics: "latency, tracing",
          },
          {
            insight_id: "duplicate",
            heading: "Duplicate uses fallback url",
            labels: ["duplicate"],
          },
        ],
      },
    };

    const results = normaliseRubeInsights(raw, {
      fallbackCapturedAt: fallbackTimestamp,
      maxItems: 3,
      idPrefix: "test",
      existingIds: new Set(["duplicate"]),
    });

    expect(results).toHaveLength(3);
    expect(results[0]).toEqual({
      id: "keep-me",
      title: "First Insight",
      excerpt: "Existing excerpt",
      source_url: "https://example.com/first",
      captured_at: "2024-02-01T12:00:00.000Z",
      tags: ["observability", "rube"],
    });
    expect(results[1]).toMatchObject({
      id: "test-2",
      title: "Second",
      excerpt: "Has summary only",
      source_url: "http://example.com/second",
      captured_at: fallbackTimestamp,
      tags: ["latency", "tracing"],
    });
    expect(results[2]).toMatchObject({
      id: "test-3",
      source_url: "https://rube.local/test-3",
      captured_at: fallbackTimestamp,
      tags: ["duplicate"],
    });
  });

  it("limits the number of items returned", () => {
    const results = normaliseRubeInsights(
      [
        { id: "a", title: "A", excerpt: "a", source_url: "https://example.com/a" },
        { id: "b", title: "B", excerpt: "b", source_url: "https://example.com/b" },
      ],
      {
        fallbackCapturedAt: fallbackTimestamp,
        maxItems: 1,
      },
    );

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("a");
  });
});

describe("shouldUseRubeInsights", () => {
  it("requires feature flag, threshold, and available slots", () => {
    expect(
      shouldUseRubeInsights({
        enabled: true,
        availableSlots: 2,
        contextLength: 10,
        minContext: 5,
      }),
    ).toBe(true);

    expect(
      shouldUseRubeInsights({
        enabled: false,
        availableSlots: 2,
        contextLength: 10,
        minContext: 5,
      }),
    ).toBe(false);

    expect(
      shouldUseRubeInsights({
        enabled: true,
        availableSlots: 0,
        contextLength: 10,
        minContext: 5,
      }),
    ).toBe(false);

    expect(
      shouldUseRubeInsights({
        enabled: true,
        availableSlots: 3,
        contextLength: 2,
        minContext: 5,
      }),
    ).toBe(false);
  });
});

describe("resolveRubeFunctionUrl", () => {
  it("prefers the override url", () => {
    expect(resolveRubeFunctionUrl("https://project.supabase.co", "https://custom.example/rube")).toBe(
      "https://custom.example/rube",
    );
  });

  it("derives a url from the supabase project domain", () => {
    expect(resolveRubeFunctionUrl("https://project.supabase.co")).toBe(
      "https://project.functions.supabase.co/rube-mcp",
    );
  });

  it("returns null when derivation is not possible", () => {
    expect(resolveRubeFunctionUrl(undefined, undefined)).toBeNull();
    expect(resolveRubeFunctionUrl("https://example.com")).toBeNull();
  });
});
