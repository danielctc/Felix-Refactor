import { cloneElement, isValidElement, type ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";

import C1Component, { type C1ReportData } from "../C1Component";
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

    renderWithProviders(<C1Component data={dataset} />);

    expect(screen.getByText(/Sentiment Score: 0.95/)).toBeInTheDocument();
    expect(screen.getByText(/Delighted with the platform's stability/)).toBeInTheDocument();

    const chartContainer = screen.getByTestId("responsive-container");
    expect(chartContainer.querySelector("svg")).not.toBeNull();

    expect(screen.getByText("Data ingestion")).toBeInTheDocument();
    expect(screen.getByText("Acme Analytics")).toBeInTheDocument();
    expect(screen.getByText("Sponsored")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View profile/i })).toHaveAttribute(
      "href",
      "https://partners.example.com/acme",
    );
    expect(screen.getByRole("link", { name: /Book clinic/i })).toHaveAttribute(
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

    renderWithProviders(<C1Component data={dataset} />);

    expect(screen.getByText("No summary provided.")).toBeInTheDocument();
    expect(screen.getByText(/No sentiment quotes available./i)).toBeInTheDocument();
    expect(screen.getByText(/No skill data available./i)).toBeInTheDocument();
    expect(screen.getByText(/No cost data available./i)).toBeInTheDocument();
    expect(screen.getByText(/No eligible partner data available./i)).toBeInTheDocument();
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

    renderWithProviders(<C1Component data={dataset} />);

    expect(screen.getByText("Eligible Partner")).toBeInTheDocument();
    expect(screen.queryByText("Stale Partner")).not.toBeInTheDocument();
    expect(screen.queryByText("Unverified Partner")).not.toBeInTheDocument();
    expect(screen.queryByText("Irrelevant Partner")).not.toBeInTheDocument();

    const renderedNames = screen.getAllByText(/Partner$/i);
    expect(renderedNames.length).toBeLessThanOrEqual(5);
  });

  it("renders the placeholder card when no data is supplied", () => {
    renderWithProviders(<C1Component data={null} />);

    expect(
      screen.getByText(/Select or build a report to view the canvas./i),
    ).toBeInTheDocument();
  });
});
