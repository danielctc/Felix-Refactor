import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import Dashboard from "../Dashboard";
import type { DashboardRow } from "@/lib/reports";
import { fetchDashboardBySlug } from "@/lib/reports";

vi.mock("@/lib/reports", () => ({
  fetchDashboardBySlug: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: {
      invoke: vi.fn(),
    },
  },
}));

describe("Dashboard page", () => {
  const mockFetchDashboardBySlug = vi.mocked(fetchDashboardBySlug);

  beforeEach(() => {
    mockFetchDashboardBySlug.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const renderWithProviders = (slug: string) => {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[`/d/${slug}`]}>
          <Routes>
            <Route path="/d/:slug" element={<Dashboard />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };

  it("renders report data for the provided slug", async () => {
    const report: DashboardRow = {
      slug: "acme",
      tenant_id: null,
      c1_response: {
        title: "Acme Observability Report",
        summary: "Streaming telemetry across the stack.",
        sentiment: { score: 0.87 },
      },
      hash: "hash",
      prompt_version: "v1",
      prompt_sha256: "sha",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_stale: false,
    };

    mockFetchDashboardBySlug.mockResolvedValue(report);

    renderWithProviders("acme");

    expect(mockFetchDashboardBySlug).toHaveBeenCalledWith("acme");

    await screen.findByText("Acme Observability Report");

    expect(screen.getByText("Streaming telemetry across the stack.")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText(/Select or build a report/i)).not.toBeInTheDocument();
    });
  });

  it("shows an error alert when the report fails to load", async () => {
    mockFetchDashboardBySlug.mockRejectedValue(new Error("Report missing"));

    renderWithProviders("missing");

    await screen.findByText(/Unable to load report/i);
    expect(screen.getByText(/Report missing/i)).toBeInTheDocument();
  });
});
