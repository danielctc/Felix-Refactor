import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@/test/user-event";
import type { UseQueryResult } from "@tanstack/react-query";

import { ReportsGrid, REPORT_CACHE_TTL_SECONDS } from "../ReportsGrid";
import { useReports, type ReportRow } from "../hooks";
import { useReportActions } from "../useReportActions";
import { renderWithProviders } from "@/test/utils";
import { toast } from "@/components/ui/use-toast";

vi.mock("../hooks", () => ({
  useReports: vi.fn(),
}));

vi.mock("../useReportActions", () => ({
  useReportActions: vi.fn(),
}));

vi.mock("@/components/ui/use-toast", () => ({
  toast: vi.fn(),
}));

const navigateMock = vi.fn();

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

const mockUseReports = vi.mocked(useReports);
const mockUseReportActions = vi.mocked(useReportActions);
const mockToast = vi.mocked(toast);

const createBaseQueryResult = (
  overrides: Partial<UseQueryResult<ReportRow[], Error>> = {},
): UseQueryResult<ReportRow[], Error> =>
  ({
    data: [] as ReportRow[],
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isRefetching: false,
    ...overrides,
  } as unknown as UseQueryResult<ReportRow[], Error>);

const createReport = (overrides: Partial<ReportRow> = {}): ReportRow => ({
  id: "report-id",
  slug: "alpha",
  stored_path: "reports/alpha.json",
  file_status: "ready",
  file_sha256: "sha-alpha",
  tenant_id: null,
  created_at: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  updated_at: new Date().toISOString(),
  user_id: "user-123",
  tool_execution_count: 0,
  tool_results_summary: {},
  detail_level: null,
  credits_used: null,
  control_frame_version: null,
  rube_insights_count: 0,
  title: "Alpha Report",
  subject: "Alpha subject",
  status: "published",
  summary: "Alpha summary",
  content: { meta: { report_type: "vendor" } },
  is_confidential: false,
  is_public: false,
  shared_at: null,
  original_slug: null,
  generation_count: 1,
  featured_type: null,
  is_sticky: false,
  sticky_order: null,
  display_type: null,
  report_type: "vendor",
  chart_generation_failed: false,
  has_charts: true,
  retry_count: 0,
  last_retry_at: null,
  error_message: null,
  prompt_id: null,
  wizard_id: null,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();

  mockUseReports.mockReturnValue(createBaseQueryResult());

  mockUseReportActions.mockReturnValue({
    openInCanvas: vi.fn().mockResolvedValue(undefined),
    emailSummary: vi.fn().mockResolvedValue(undefined),
    exportPdf: vi.fn().mockResolvedValue(undefined),
    deleteReport: vi.fn().mockResolvedValue(undefined),
    isOpeningReport: vi.fn().mockReturnValue(false),
    isEmailing: false,
    isExporting: false,
    isDeleting: false,
    canExportPdf: true,
  });

  navigateMock.mockReset();
});

describe("ReportsGrid", () => {
  it("renders loading skeletons while reports are loading", () => {
    mockUseReports.mockReturnValue(createBaseQueryResult({
      isPending: true,
    }));

    const { container } = renderWithProviders(<ReportsGrid />);

    expect(container.querySelectorAll(".animate-pulse").length).toBe(6);
  });

  it("shows an error state when the reports query fails", () => {
    mockUseReports.mockReturnValue(
      createBaseQueryResult({
        isError: true,
        error: new Error("Network unavailable"),
      }),
    );

    renderWithProviders(<ReportsGrid />);

    expect(screen.getByText(/Network unavailable/i)).toBeInTheDocument();
  });

  it("filters reports by type, scope, and TTL", async () => {
    const now = Date.now();
    const withinTtl = new Date(now - 2 * 60 * 60 * 1000).toISOString();
    const anotherWithinTtl = new Date(now - 24 * 60 * 60 * 1000).toISOString();
    const expired = new Date(now - (REPORT_CACHE_TTL_SECONDS + 60) * 1000).toISOString();

    const reports: ReportRow[] = [
      createReport({
        id: "1",
        slug: "alpha",
        subject: "Alpha subject",
        created_at: withinTtl,
        content: { meta: { report_type: "vendor" } },
      }),
      createReport({
        id: "2",
        slug: "beta",
        subject: "Beta subject",
        tenant_id: "tenant-1",
        created_at: anotherWithinTtl,
        content: { meta: { report_type: "comparison" } },
        summary: "Beta summary",
      }),
      createReport({
        id: "3",
        slug: "gamma",
        subject: "Gamma subject",
        created_at: expired,
        content: { meta: { report_type: "practice" } },
      }),
    ];

    mockUseReports.mockReturnValue(createBaseQueryResult({ data: reports }));

    const { container } = renderWithProviders(<ReportsGrid />);
    const user = userEvent.setup();

    expect(screen.getByText(/Alpha subject/i)).toBeInTheDocument();
    expect(screen.getByText(/Beta subject/i)).toBeInTheDocument();
    expect(screen.queryByText(/Gamma subject/i)).not.toBeInTheDocument();

    await user.type(screen.getByPlaceholderText(/Search reports/i), "beta");

    expect(screen.getByText(/Beta subject/i)).toBeInTheDocument();
    expect(screen.queryByText(/Alpha subject/i)).not.toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/Search reports/i));

    const typeFilter = screen.getByLabelText(/Filter by type/i);
    await user.click(typeFilter);
    await user.click(screen.getByRole("option", { name: /comparison/i }));

    expect(screen.getByText(/Beta subject/i)).toBeInTheDocument();
    expect(screen.queryByText(/Alpha subject/i)).not.toBeInTheDocument();

    const scopeFilter = screen.getByLabelText(/Filter by scope/i);
    await user.click(scopeFilter);
    await user.click(screen.getByRole("option", { name: /tenant/i }));

    expect(screen.getByText(/Beta subject/i)).toBeInTheDocument();

    await user.click(scopeFilter);
    await user.click(screen.getByRole("option", { name: /all scopes/i }));

    expect(container).toMatchSnapshot();
  });

  it("invokes card-level actions", async () => {
    const report = createReport({ id: "action-1", slug: "action-report" });

    mockUseReports.mockReturnValue(createBaseQueryResult({ data: [report] }));

    const openInCanvas = vi.fn().mockResolvedValue(undefined);
    const emailSummary = vi.fn().mockResolvedValue(undefined);
    const exportPdf = vi.fn().mockResolvedValue(undefined);
    const deleteReport = vi.fn().mockResolvedValue(undefined);

    mockUseReportActions.mockReturnValue({
      openInCanvas,
      emailSummary,
      exportPdf,
      deleteReport,
      isOpeningReport: vi.fn().mockReturnValue(false),
      isEmailing: false,
      isExporting: false,
      isDeleting: false,
      canExportPdf: true,
    });

    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    const user = userEvent.setup();

    renderWithProviders(<ReportsGrid />);

    await user.click(screen.getByRole("button", { name: /Open in canvas/i }));

    await waitFor(() => {
      expect(openInCanvas).toHaveBeenCalledWith(report);
    });
    expect(navigateMock).toHaveBeenCalledWith("/d/action-report");

    const actionsTrigger = screen.getByLabelText(/Actions for action-report/i);
    await user.click(actionsTrigger);
    await user.click(screen.getByRole("menuitem", { name: /Email summary/i }));

    await waitFor(() => {
      expect(emailSummary).toHaveBeenCalledWith(report);
    });

    await user.click(actionsTrigger);
    await user.click(screen.getByRole("menuitem", { name: /Export PDF/i }));

    await waitFor(() => {
      expect(exportPdf).toHaveBeenCalledWith(report);
    });

    await user.click(actionsTrigger);
    await user.click(screen.getByRole("menuitem", { name: /Delete/i }));

    await waitFor(() => {
      expect(deleteReport).toHaveBeenCalledWith(report);
    });

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(mockToast).not.toHaveBeenCalled();
  });
});
