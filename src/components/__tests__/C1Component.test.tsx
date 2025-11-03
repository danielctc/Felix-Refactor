import { cloneElement, isValidElement, type ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";

import C1Component, { type C1ReportData } from "../C1Component";

import {
  DEFAULT_PARTNER_WEIGHTS,
  deriveActionHref,
  extractInterestTags,
  extractWeightConfig,
  getPartnerTags,
  preprocessPartners,
} from "@/features/dashboards/c1/partners";
import { renderWithProviders } from "@/test/utils";

vi.mock("recharts", async () => {
  const actual = await vi.importActual<typeof import("recharts")>("recharts");
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div data-testid="responsive-container">
        {isValidElement(children)
          ? cloneElement(children, { width: 400, height: 300 })
          : children}
      </div>
    ),
  };
});

describe("C1Component", () => {
  it("renders sentiment badge and radar chart when data is provided", () => {
    const dataset: C1ReportData = {
      title: "Launch Readiness Report",
      summary: "All systems nominal.",
      sentiment: {
        score: 0.953,
        quotes: [
          {
            quote: "Delighted with the platform's stability",
            sentiment: "positive",
            source: "CTO",
          },
        ],
      },
      metadata: {
        interest_tags: ["observability", "automation"],
        partner_weights: {
          tag_match_weight: 0.6,
          freshness_weight: 0.25,
          engagement_weight: 0.1,
          sponsored_weight: 0.05,
        },
      },
      skills: {
        radar: [
          { name: "Observability", score: 88 },
          { name: "Automation", score: 92 },
        ],
      },
      costs: {
        currency: "$",
        total_cost: 150000,
        items: [
          { label: "Data ingestion", amount: 50000, period: "monthly" },
          { label: "Storage", amount: 100000, period: "annual" },
        ],
      },
      partners: {
        summary: "Strong partnerships across analytics and observability.",
        items: [
          {
            name: "Acme Analytics",
            offering: "Insights",
            category: "Data",
            impact: "Provides real-time anomaly detection.",
            summary: "Trusted observability consultancy.",
            tier: "featured",
            sponsored: true,
            verified_level: "domain_verified",
            tags: ["Observability", "SRE"],
            updated_at: new Date().toISOString(),
            profile_url: "https://partners.example.com/acme",
            clinic_url: "https://partners.example.com/acme/clinic",
            engagement_score: 0.42,
          },
        ],
      },
    };

    const view = renderWithProviders(<C1Component data={dataset} />);

    expect(view.getByText(/Sentiment Score: 0.95/)).toBeInTheDocument();
    expect(view.getByText(/Delighted with the platform's stability/)).toBeInTheDocument();

    const chartContainer = view.getByTestId("responsive-container");
    expect(chartContainer.querySelector("svg")).not.toBeNull();

    expect(view.getByText("Data ingestion")).toBeInTheDocument();
    expect(view.getByText("Acme Analytics")).toBeInTheDocument();
    expect(view.getByText("Sponsored")).toBeInTheDocument();
    expect(view.getByRole("link", { name: /View profile/i })).toHaveAttribute(
      "href",
      "https://partners.example.com/acme",
    );
    expect(view.getByRole("link", { name: /Book clinic/i })).toHaveAttribute(
      "href",
      "https://partners.example.com/acme/clinic",
    );

  });

  it("renders empty states when optional sections are missing", () => {
    const dataset: C1ReportData = {
      title: "Minimal Report",
      summary: "",
      sentiment: { quotes: [] },
      skills: { radar: [] },
      costs: {},
      partners: {},
    };

    const view = renderWithProviders(<C1Component data={dataset} />);

    expect(view.getByText("No summary provided.")).toBeInTheDocument();
    expect(view.getByText(/No sentiment quotes available./i)).toBeInTheDocument();
    expect(view.getByText(/No skill data available./i)).toBeInTheDocument();
    expect(view.getByText(/No cost data available./i)).toBeInTheDocument();
    expect(view.getByText(/No eligible partner data available./i)).toBeInTheDocument();
  });

  it("filters partners using freshness, verification, and tag criteria", () => {
    const ninetyOneDaysAgo = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
    const dataset: C1ReportData = {
      title: "Partner Eligibility",
      summary: "Testing eligibility filters.",
      metadata: {
        interest_tags: ["observability"],
      },
      partners: {
        items: [
          {
            name: "Eligible Partner",
            verified_level: "certified",
            tags: ["Observability"],
            updated_at: new Date().toISOString(),
            profile_url: "https://partners.example.com/eligible",
          },
          {
            name: "Stale Partner",
            verified_level: "domain_verified",
            tags: ["Observability"],
            updated_at: ninetyOneDaysAgo,
          },
          {
            name: "Unverified Partner",
            tags: ["Observability"],
            updated_at: new Date().toISOString(),
          },
          {
            name: "Irrelevant Partner",
            verified_level: "domain_verified",
            tags: ["Security"],
            updated_at: new Date().toISOString(),
          },
          {
            name: "Bonus Partner",
            verified_level: "domain_verified",
            tags: ["Observability"],
            updated_at: new Date().toISOString(),
          },
          {
            name: "Overflow Partner",
            verified_level: "domain_verified",
            tags: ["Observability"],
            updated_at: new Date().toISOString(),
          },
        ],
      },
    };

    const view = renderWithProviders(<C1Component data={dataset} />);

    expect(view.getByText("Eligible Partner")).toBeInTheDocument();
    expect(view.queryByText("Stale Partner")).not.toBeInTheDocument();
    expect(view.queryByText("Unverified Partner")).not.toBeInTheDocument();
    expect(view.queryByText("Irrelevant Partner")).not.toBeInTheDocument();

    const renderedNames = view.getAllByText(/Partner$/i);
    expect(renderedNames.length).toBeLessThanOrEqual(5);
  });

  it("renders the placeholder card when no data is supplied", () => {
    const view = renderWithProviders(<C1Component data={null} />);

    expect(
      view.getByText(/Select or build a report to view the canvas./i),
    ).toBeInTheDocument();
  });
});

describe("partner utilities", () => {
  it("merges metadata overrides into the default weights", () => {
    const overrides = extractWeightConfig({
      partner_weights: {
        tag_match_weight: 0.7,
        freshness_weight: 0.2,
        engagement_weight: 0.05,
      },
    } as C1ReportData["metadata"]);

    expect(overrides).toEqual({
      ...DEFAULT_PARTNER_WEIGHTS,
      tagMatch: 0.7,
      freshness: 0.2,
      engagement: 0.05,
    });
  });

  it("deduplicates partner tags while preserving order", () => {
    const tags = getPartnerTags({
      name: "Tag Tester",
      tags: ["Cloud", " cloud", "AI"],
      tech_tags: ["cloud", "Edge"],
    });

    expect(tags).toEqual(["Cloud", "AI", "Edge"]);
  });

  it("filters and ranks partners using verification and weighting", () => {
    const now = new Date().toISOString();
    const partners = [
      {
        name: "Eligible", 
        verified_level: "domain_verified",
        tags: ["Observability"],
        updated_at: now,
        engagement_score: 0.2,
      },
      {
        name: "Sponsored",
        verified_level: "certified",
        tags: ["Observability"],
        updated_at: now,
        sponsored: true,
        engagement_score: 0.1,
      },
      {
        name: "Unverified",
        tags: ["Observability"],
        updated_at: now,
      },
    ];

    const result = preprocessPartners(partners, { interest_tags: ["Observability"] });

    expect(result.map((partner) => partner.name)).toEqual(["Sponsored", "Eligible"]);
    expect(result.every((partner) => typeof partner.score === "number")).toBe(true);
  });

  it("derives profile and clinic URLs from actions when explicit links are missing", () => {
    const partner = {
      name: "Action Only",
      actions: [
        { label: "View Profile", href: "https://example.com/profile" },
        { label: "Clinic booking", href: "https://example.com/clinic" },
      ],
    };

    expect(deriveActionHref(partner as any, "profile")).toBe("https://example.com/profile");
    expect(deriveActionHref(partner as any, "clinic")).toBe("https://example.com/clinic");
  });
});
