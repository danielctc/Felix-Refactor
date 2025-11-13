import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { Route, Routes } from "react-router-dom";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@/test/user-event";

import Dashboard from "../Dashboard";
import type { DashboardRow } from "@/lib/reports";
import { fetchDashboardBySlug } from "@/lib/reports";
import { supabase } from "@/integrations/supabase/client";
import { renderWithProviders } from "@/test/utils";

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
  const mockInvoke = vi.mocked(supabase.functions.invoke);

  const renderDashboard = (initialEntry = "/d/acme") =>
    renderWithProviders(
      <Routes>
        <Route path="/d" element={<Dashboard />} />
        <Route path="/d/:slug" element={<Dashboard />} />
      </Routes>,
      {
        routerProps: { initialEntries: [initialEntry] },
      },
    );

  const createReport = (overrides: Partial<DashboardRow> = {}): DashboardRow => ({
    slug: "acme",
    tenant_id: null,
    owner_id: "00000000-0000-0000-0000-000000000000",
    processing_status: "completed",
    processing_error: null,
    c1_response: {
      title: "Acme Observability Report",
      summary: "Streaming telemetry across the stack.",
      sentiment: { score: 0.87 },
    },
    hash: "hash",
    prompt_version: null,
    prompt_sha256: null,
    created_at: null,
    updated_at: null,
    expires_at: "2024-12-31T23:59:59Z",
    is_stale: false,
    is_confidential: false,
    featured_type: null,
    ...overrides,
  });

  beforeEach(() => {
    mockFetchDashboardBySlug.mockReset();
    mockInvoke.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("renders report data for the provided slug", async () => {
    mockFetchDashboardBySlug.mockResolvedValue(createReport());

    renderDashboard("/d/acme");

    expect(mockFetchDashboardBySlug).toHaveBeenCalledWith("acme");

    await screen.findByText("Acme Observability Report");

    expect(
      screen.getByText("Streaming telemetry across the stack."),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText(/Select or build a report/i)).not.toBeInTheDocument();
    });
  });

  it("shows an error alert when the report fails to load", async () => {
    mockFetchDashboardBySlug.mockRejectedValue(new Error("Report missing"));

    renderDashboard("/d/missing");

    await screen.findByText(/Unable to load report/i);
    expect(screen.getByText(/Report missing/i)).toBeInTheDocument();
  });

  it("displays a stale warning when the cached report is flagged", async () => {
    mockFetchDashboardBySlug.mockResolvedValue(
      createReport({ is_stale: true }),
    );

    renderDashboard();

    await screen.findByText(/Stale data/i);
    expect(
      screen.getByText(/Use the refresh control to rebuild it/i),
    ).toBeInTheDocument();
  });

  it("shows an error alert if the refresh mutation fails", async () => {
    mockFetchDashboardBySlug.mockResolvedValue(createReport());
    mockInvoke.mockResolvedValue({
      data: null,
      error: { message: "Function failure" },
    });

    renderDashboard();

    await screen.findByText("Acme Observability Report");

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Refresh report/i }));

    await waitFor(() => {
      expect(screen.getByText(/Refresh failed/i)).toBeInTheDocument();
      expect(screen.getByText(/Function failure/i)).toBeInTheDocument();
    });
  });

  it("renders the slug missing alert when no slug parameter is provided", async () => {
    renderDashboard("/d");

    expect(mockFetchDashboardBySlug).not.toHaveBeenCalled();

    await screen.findByText(/Missing slug/i);
    expect(
      screen.getByText(/Provide a report slug in the URL/i),
    ).toBeInTheDocument();
  });
});
