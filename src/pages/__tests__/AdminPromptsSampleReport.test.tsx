import { describe, it, expect, beforeEach, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";

import AdminPrompts from "../AdminPrompts";
import { renderWithProviders } from "@/test/utils";
import userEvent from "@/test/user-event";
import type { SampleReportResult } from "@/features/reports/usePromptManager";

const activePrompt = {
  id: "prompt-1",
  content: "Prompt body",
  version: "1.0",
  sha256: "sha",
  scope: "global" as const,
  type: "comparison" as const,
  is_active: true,
  tenant_id: null,
  prompt_key: "universal_report",
  created_at: new Date().toISOString(),
};

const sampleResponse: SampleReportResult = {
  prompt: {
    id: "prompt-1",
    version: "1.0",
    scope: "global",
    type: "comparison",
    sha256: "sha",
    preview: "Prompt preview",
  },
  control_frame: {
    id: "cf-1",
    name: "UK CIO sandbox",
    description: "Preview control frame",
    persona: "UK CIO persona",
    subject: {
      title: "Comparison spotlight",
      slug: "comparison-spotlight",
      report_type: "comparison",
      timeframe: "Last 90 days",
      comparison_set: ["Skyline", "Northwind"],
    },
    guardrails: ["Only cite verified context"],
    tools: ["search", "sentiment"],
  },
  run: {
    run_id: "run-123",
    started_at: "2024-01-01T00:00:00.000Z",
    completed_at: "2024-01-01T00:00:03.200Z",
    duration_ms: 3200,
    status: "success",
    sections: [
      {
        key: "executive_summary",
        title: "Executive summary",
        summary: "High-level overview",
        insights: ["Insight one", "Insight two"],
        validation: { status: "passed" },
      },
      {
        key: "actions",
        title: "Actions",
        summary: "Recommended actions",
        insights: ["Action one"],
        validation: { status: "warning", message: "Missing cost evidence" },
      },
    ],
    tool_logs: [
      {
        tool: "search",
        status: "success",
        duration_ms: 1200,
        raw_output: "Authorization: Bearer [REDACTED]",
      },
    ],
    validation_failures: [
      {
        name: "schema.guard",
        severity: "warning",
        message: "Optional partner block omitted",
      },
    ],
    raw_output: {},
  },
};

const runSampleMutation = {
  mutateAsync: vi.fn<(promptId?: string) => Promise<SampleReportResult>>(),
  isPending: false,
};

vi.mock("@/components/DashboardLayout", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/useRequireAdmin", () => ({
  useRequireAdmin: () => ({ isAdmin: true, loading: false }),
}));

vi.mock("@/features/reports/usePromptManager", () => ({
  usePrompts: () => ({ data: [activePrompt], isLoading: false }),
  useCreatePrompt: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdatePrompt: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeactivatePrompt: () => ({ mutate: vi.fn(), isPending: false }),
  useRunSampleReport: () => runSampleMutation,
  getAvailableVariables: () => ({ PRIMARY_COLOR: "Primary color" }),
  previewPromptSubstitution: (content: string) => content,
}));

describe("AdminPrompts sample report", () => {
  beforeEach(() => {
    runSampleMutation.mutateAsync.mockReset();
    runSampleMutation.mutateAsync.mockResolvedValue(sampleResponse);
    runSampleMutation.isPending = false;
  });

  it("executes the sample run and renders the response", async () => {
    renderWithProviders(<AdminPrompts />);

    const runButton = screen.getByRole("button", { name: /Run sample report/i });
    const user = userEvent.setup();
    await user.click(runButton);

    await screen.findByText(/Sample run output/i);

    expect(runSampleMutation.mutateAsync).toHaveBeenCalledWith("prompt-1");
    expect(screen.getByText(/Executive summary/)).toBeInTheDocument();
    expect(screen.getByText(/Tool logs/)).toBeInTheDocument();
    expect(screen.getByText(/Missing cost evidence/)).toBeInTheDocument();

    const clearButton = screen.getByRole("button", { name: /Clear preview/i });
    await user.click(clearButton);

    await waitFor(() => {
      expect(screen.queryByText(/Sample run output/i)).not.toBeInTheDocument();
    });
  });
});
