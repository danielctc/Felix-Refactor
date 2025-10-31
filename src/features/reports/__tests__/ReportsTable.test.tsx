import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ReportsTable } from "../ReportsTable";
import { useReports, type ReportRow } from "../hooks";
import { renderWithProviders } from "@/test/utils";

vi.mock("../hooks", () => ({
  useReports: vi.fn(),
}));

describe("ReportsTable", () => {
  const mockUseReports = vi.mocked(useReports);

  const createBaseResult = () => ({
    data: [] as ReportRow[] | undefined,
    isLoading: false,
    isError: false,
    error: null as Error | null,
    refetch: vi.fn(),
    isRefetching: false,
  });

  const createReport = (overrides: Partial<ReportRow> = {}): ReportRow => ({
    id: "1",
    slug: "alpha",
    stored_path: "reports/alpha.json",
    file_status: "ready",
    file_sha256: "sha-alpha",
    tenant_id: null,
    created_at: "2023-01-01T12:00:00Z",
    ...overrides,
  });

  beforeEach(() => {
    mockUseReports.mockReset();
    mockUseReports.mockReturnValue(createBaseResult());
  });

  it("renders loading skeletons while the reports query is pending", () => {
    mockUseReports.mockReturnValue({
      ...createBaseResult(),
      isLoading: true,
    });

    const { container } = renderWithProviders(<ReportsTable />);

    expect(container.querySelectorAll(".animate-pulse").length).toBe(5);
  });

  it("shows an error banner when the reports query fails", () => {
    mockUseReports.mockReturnValue({
      ...createBaseResult(),
      isError: true,
      error: new Error("Network unavailable"),
    });

    renderWithProviders(<ReportsTable />);

    expect(
      screen.getByText(/Failed to load reports: Network unavailable/i),
    ).toBeInTheDocument();
  });

  it("supports searching and filtering reports", async () => {
    const reports = [
      createReport({
        id: "1",
        slug: "alpha",
        stored_path: "reports/alpha.json",
        file_status: "ready",
        file_sha256: "sha-alpha",
        created_at: "2023-01-01T12:00:00Z",
      }),
      createReport({
        id: "2",
        slug: "beta",
        stored_path: "reports/beta.json",
        file_status: "pending",
        file_sha256: "sha-beta",
        created_at: "2023-02-01T08:30:00Z",
      }),
    ];

    mockUseReports.mockReturnValue({
      ...createBaseResult(),
      data: reports,
    });

    const { container } = renderWithProviders(<ReportsTable />);
    const user = userEvent.setup();

    const searchInput = screen.getByPlaceholderText(
      /Search by slug or storage path/i,
    );

    await user.type(searchInput, "beta");

    expect(screen.getByText("beta")).toBeInTheDocument();
    expect(screen.queryByText("alpha")).not.toBeInTheDocument();

    await user.clear(searchInput);

    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: /pending/i }));

    expect(screen.getByText("beta")).toBeInTheDocument();
    expect(screen.queryByText("alpha")).not.toBeInTheDocument();

    await user.type(searchInput, "gamma");

    expect(
      screen.getByText(/No reports match the current filters./i),
    ).toBeInTheDocument();

    expect(container).toMatchSnapshot();
  });
});
