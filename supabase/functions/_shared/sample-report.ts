// @ts-nocheck
import { getEnvValue } from "./redaction.ts";

export interface PromptRecord {
  id: string;
  content: string;
  version: string;
  scope: string;
  type: string | null;
  sha256: string;
  prompt_key?: string;
  name?: string | null;
}

export interface ControlFrameSubject {
  title: string;
  slug: string;
  report_type: string;
  timeframe: string;
  comparison_set: string[];
}

export interface ControlFrame {
  id: string;
  name: string;
  description: string;
  persona: string;
  subject: ControlFrameSubject;
  guardrails: string[];
  tools: string[];
}

export interface SampleReportSection {
  key: string;
  title: string;
  summary: string;
  insights: string[];
  validation: {
    status: "passed" | "warning" | "failed";
    message?: string;
  };
}

export interface SampleReportToolLog {
  tool: string;
  status: "success" | "error";
  duration_ms: number;
  raw_output: string;
}

export interface SampleReportValidationFailure {
  name: string;
  severity: "warning" | "error";
  message: string;
}

export interface SampleReportRun {
  run_id: string;
  started_at: string;
  completed_at: string;
  duration_ms: number;
  status: "success" | "error";
  sections: SampleReportSection[];
  tool_logs: SampleReportToolLog[];
  validation_failures: SampleReportValidationFailure[];
  raw_output: Record<string, unknown>;
}

export interface SampleReportResponse {
  prompt: {
    id: string;
    version: string;
    scope: string;
    type: string | null;
    sha256: string;
    preview: string;
  };
  control_frame: ControlFrame;
  run: SampleReportRun;
}

export const DEFAULT_CONTROL_FRAME: ControlFrame = {
  id: "control-frame-sample",
  name: "Global CIO comparison sandbox",
  description:
    "Demonstrates how the active prompt behaves for a UK-based CIO comparing multicloud observability options.",
  persona: "UK CIO evaluating observability platforms",
  subject: {
    title: "Modern observability stack comparison",
    slug: "sample-observability-stack",
    report_type: "comparison",
    timeframe: "Last 90 days",
    comparison_set: ["Skyline Cloud", "Northwind Observability"],
  },
  guardrails: [
    "Only cite context with verifiable public sources",
    "Highlight UK data residency and compliance requirements",
    "Surface any premium support or migration blockers",
  ],
  tools: ["search", "sentiment", "context_summariser"],
};

const DEFAULT_INSIGHTS = [
  "Skyline Cloud accelerates hybrid telemetry onboarding with prebuilt service maps",
  "Northwind Observability wins on price-performance for AI-driven anomaly detection",
  "Both vendors trail leaders on providing UK sovereign data processing guarantees",
];

const DEFAULT_ACTIONS = [
  "Run a 30-day pilot with Skyline Cloud focused on hybrid telemetry coverage",
  "Stage a joint risk workshop with Northwind to close gaps on UK data residency",
  "Prepare a FinOps review to quantify spend swings under both licensing models",
];

const DEFAULT_VALIDATION_WARNINGS: SampleReportValidationFailure[] = [
  {
    name: "sentiment.safety",
    severity: "warning",
    message:
      "One Reddit quote referenced an unpublished roadmap item and was flagged for manual review.",
  },
];

function createPreview(content: string, limit = 260): string {
  const trimmed = content.trim();
  if (trimmed.length <= limit) {
    return trimmed;
  }
  return `${trimmed.slice(0, limit).trimEnd()}…`;
}

export interface GenerateSampleReportOptions {
  prompt: PromptRecord;
  controlFrame?: ControlFrame;
  now?: Date;
  runId?: string;
}

export function generateSampleReport({
  prompt,
  controlFrame = DEFAULT_CONTROL_FRAME,
  now = new Date(),
  runId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `sample-run-${Math.random().toString(36).slice(2)}`,
}: GenerateSampleReportOptions): SampleReportResponse {
  const startedAt = now;
  const completedAt = new Date(startedAt.getTime() + 3200);

  const activePromptPreview = createPreview(prompt.content);

  const persona = controlFrame.persona;
  const subjectTitle = controlFrame.subject.title;
  const timeframe = controlFrame.subject.timeframe;
  const tools = controlFrame.tools;

  const sections: SampleReportSection[] = [
    {
      key: "executive_summary",
      title: "Executive summary",
      summary: `Balanced guidance for the ${persona.toLowerCase()} on ${subjectTitle.toLowerCase()}.`,
      insights: DEFAULT_INSIGHTS.slice(0, 3),
      validation: { status: "passed" },
    },
    {
      key: "key_findings",
      title: "Key findings",
      summary: `Evidence-led findings over the ${timeframe.toLowerCase()} observation window.`,
      insights: DEFAULT_INSIGHTS,
      validation: { status: "passed" },
    },
    {
      key: "actions",
      title: "Recommended actions",
      summary: "Operational steps prioritised for the next 90 days.",
      insights: DEFAULT_ACTIONS,
      validation: { status: "warning", message: "Actions assume existing hybrid telemetry capability." },
    },
  ];

  const sensitiveToken = getEnvValue("ENRICHMENT_SERVICE_TOKEN") ?? "token-placeholder";

  const toolLogs: SampleReportToolLog[] = tools.map((tool, index) => ({
    tool,
    status: "success",
    duration_ms: 600 + index * 420,
    raw_output:
      `Tool ${tool} completed for ${subjectTitle}. Authorization: Bearer ${sensitiveToken}. Matched ${(index + 1) * 2} artefacts.`,
  }));

  const rawOutput = {
    meta: {
      slug: controlFrame.subject.slug,
      generated_at: completedAt.toISOString(),
      report_type: controlFrame.subject.report_type,
      prompt_version: prompt.version,
      prompt_sha256: prompt.sha256,
      control_frame_id: controlFrame.id,
    },
    sections: sections.map((section) => ({
      key: section.key,
      summary: section.summary,
      insights: section.insights,
    })),
    guardrails: controlFrame.guardrails,
  } satisfies Record<string, unknown>;

  const run: SampleReportRun = {
    run_id: runId,
    started_at: startedAt.toISOString(),
    completed_at: completedAt.toISOString(),
    duration_ms: completedAt.getTime() - startedAt.getTime(),
    status: "success",
    sections,
    tool_logs: toolLogs,
    validation_failures: DEFAULT_VALIDATION_WARNINGS,
    raw_output: rawOutput,
  };

  return {
    prompt: {
      id: prompt.id,
      version: prompt.version,
      scope: prompt.scope,
      type: prompt.type,
      sha256: prompt.sha256,
      preview: activePromptPreview,
    },
    control_frame: controlFrame,
    run,
  };
}
