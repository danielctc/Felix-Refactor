import { describe, expect, it } from "vitest";

import {
  DEFAULT_REPORT_BRIEF_STATE,
  buildDescriptiveSlug,
  composeSubjectFromBrief,
} from "../report-brief";

describe("composeSubjectFromBrief", () => {
  it("builds a narrative from provided fields", () => {
    const subject = composeSubjectFromBrief({
      ...DEFAULT_REPORT_BRIEF_STATE,
      entity: "Acme Cloud",
      objective: "platform adoption drivers",
      audience: "executive stakeholders",
      timeframe: "Q1 2025",
      tone: "Optimistic",
      language: "Spanish",
      comparisonTargets: ["Contoso", "Fabrikam"],
      keyQuestions: "What is the growth outlook?",
      additionalContext: "Focus on EMEA signals.",
    });

    expect(subject).toContain("Acme Cloud");
    expect(subject).toContain("platform adoption drivers");
    expect(subject).toContain("executive stakeholders");
    expect(subject).toContain("Q1 2025");
    expect(subject).toContain("Compare performance with Contoso, Fabrikam");
    expect(subject).toContain("Respond in Spanish");
  });

  it("returns a fallback when the brief is empty", () => {
    expect(composeSubjectFromBrief(DEFAULT_REPORT_BRIEF_STATE)).toBe(
      "Generate an insights report.",
    );
  });
});

describe("buildDescriptiveSlug", () => {
  it("combines multiple fields into a slug", () => {
    const slug = buildDescriptiveSlug({
      title: "Acme Cloud Overview",
      audience: "Executive Stakeholders",
      timeframe: "Q1 2025",
      reportType: "Market Pulse",
      language: "Spanish",
      comparisonTargets: ["Contoso", "Fabrikam"],
    });

    expect(slug).toBe("acme-cloud-overview-executive-stakeholders-q1-2025-market-pulse-spanish-contoso-fabrikam");
  });

  it("deduplicates identical segments", () => {
    const slug = buildDescriptiveSlug({
      title: "Acme Cloud Overview",
      audience: "Acme Cloud Team",
      comparisonTargets: ["Acme Cloud"],
    });

    expect(slug).toBe("acme-cloud-overview-acme-cloud-team");
  });

  it("falls back to report when empty", () => {
    const slug = buildDescriptiveSlug({ title: "" });
    expect(slug).toBe("report");
  });
});
