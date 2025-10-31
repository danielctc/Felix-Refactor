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
          },
        ],
      },
    };

    const { baseElement } = renderWithProviders(<C1Component data={dataset} />);

    expect(screen.getByText(/Sentiment Score: 0.95/)).toBeInTheDocument();
    expect(screen.getByText(/Delighted with the platform's stability/)).toBeInTheDocument();

    const chartContainer = screen.getByTestId("responsive-container");
    expect(chartContainer.querySelector("svg")).not.toBeNull();

    expect(screen.getByText("Data ingestion")).toBeInTheDocument();
    expect(screen.getByText("Acme Analytics")).toBeInTheDocument();

    expect(baseElement).toMatchSnapshot();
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
    expect(screen.getByText(/No partner data available./i)).toBeInTheDocument();
  });

  it("renders the placeholder card when no data is supplied", () => {
    renderWithProviders(<C1Component data={null} />);

    expect(
      screen.getByText(/Select or build a report to view the canvas./i),
    ).toBeInTheDocument();
  });
});
