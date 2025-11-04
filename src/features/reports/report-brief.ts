export interface ReportBriefState {
  entity: string;
  objective: string;
  audience: string;
  timeframe: string;
  tone: string;
  language: string;
  comparisonTargets: string[];
  keyQuestions: string;
  additionalContext: string;
}

export const DEFAULT_REPORT_BRIEF_STATE: ReportBriefState = {
  entity: "",
  objective: "",
  audience: "",
  timeframe: "",
  tone: "Balanced",
  language: "English",
  comparisonTargets: [],
  keyQuestions: "",
  additionalContext: "",
};

const sanitizeSentence = (value: string) => value.trim().replace(/\s+/g, " ");

const joinClauses = (clauses: string[]) =>
  clauses
    .map((clause) => sanitizeSentence(clause))
    .filter((clause) => clause.length > 0)
    .join(". ");

export function composeSubjectFromBrief(brief: ReportBriefState) {
  const clauses: string[] = [];

  if (brief.entity) {
    clauses.push(`Create a comprehensive analysis of ${brief.entity}`);
  }

  if (brief.objective) {
    clauses.push(`Emphasize ${brief.objective}`);
  }

  if (brief.audience) {
    clauses.push(`Target the insights to ${brief.audience}`);
  }

  if (brief.timeframe) {
    clauses.push(`Focus on the ${brief.timeframe} timeframe`);
  }

  if (brief.comparisonTargets.length > 0) {
    clauses.push(`Compare performance with ${brief.comparisonTargets.join(", ")}`);
  }

  if (brief.keyQuestions) {
    clauses.push(`Answer these key questions: ${brief.keyQuestions}`);
  }

  if (brief.additionalContext) {
    clauses.push(`Incorporate this additional context: ${brief.additionalContext}`);
  }

  if (brief.tone) {
    clauses.push(`Use a ${brief.tone.toLowerCase()} tone throughout the report`);
  }

  let subject = joinClauses(clauses);

  if (subject) {
    subject = `${subject}.`;
  }

  if (brief.language) {
    subject = `${subject} Respond in ${brief.language}.`.trim();
  }

  return subject || "Generate an insights report.";
}

const normalizeSlugPart = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export interface SlugInput {
  title: string;
  audience?: string;
  timeframe?: string;
  reportType?: string;
  language?: string;
  comparisonTargets?: string[];
}

export function buildDescriptiveSlug({
  title,
  audience,
  timeframe,
  reportType,
  language,
  comparisonTargets,
}: SlugInput) {
  const parts = [title, audience, timeframe, reportType, language]
    .concat(comparisonTargets ?? [])
    .map((part) => (part ? normalizeSlugPart(part) : ""))
    .filter(Boolean);

  if (parts.length === 0) {
    return "report";
  }

  return Array.from(new Set(parts)).join("-");
}

export interface ReportBuilderPayloadPreview {
  slug: string;
  subject: string;
  reportType?: string;
  contextBundleIds: string[];
  comparisonWeights?: Record<string, unknown>;
  sentimentOptions?: Record<string, unknown>;
  systemPrompt?: string;
  controlFrameId?: string;
}

export const buildPayloadPreview = ({
  slug,
  subject,
  reportType,
  contextBundleIds,
  comparisonWeights,
  sentimentOptions,
  systemPrompt,
  controlFrameId,
}: ReportBuilderPayloadPreview) => {
  const preview: Record<string, unknown> = {
    slug,
    subject,
  };

  if (reportType) {
    preview.reportType = reportType;
  }

  if (contextBundleIds.length > 0) {
    preview.contextBundleIds = contextBundleIds;
  }

  if (comparisonWeights && Object.keys(comparisonWeights).length > 0) {
    preview.comparisonWeights = comparisonWeights;
  }

  if (sentimentOptions && Object.keys(sentimentOptions).length > 0) {
    preview.sentimentOptions = sentimentOptions;
  }

  if (systemPrompt) {
    preview.systemPromptOverride = systemPrompt;
  }

  if (controlFrameId) {
    preview.controlFrameId = controlFrameId;
  }

  return preview;
};
