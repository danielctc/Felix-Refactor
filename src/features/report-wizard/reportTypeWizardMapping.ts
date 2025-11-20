export type ReportTypeId = "comparison" | "vendor" | "technology" | "practice";

/**
 * Maps legacy report types to their corresponding wizard slugs
 * This is the SINGLE SOURCE OF TRUTH for wizard slugs
 */
export const REPORT_TYPE_WIZARD_MAPPING: Record<ReportTypeId, string> = {
  comparison: "comparison-report",
  vendor: "vendor-assessment-comprehensive",
  technology: "technology-evaluation",
  practice: "practice-assessment",
};

/**
 * Get wizard slug for a given report type
 */
export function getWizardSlugForReportType(reportType: string): string | null {
  return REPORT_TYPE_WIZARD_MAPPING[reportType as ReportTypeId] || null;
}

/**
 * Validates that a wizard slug exists in the mapping
 */
export function isValidWizardSlug(slug: string): boolean {
  return Object.values(REPORT_TYPE_WIZARD_MAPPING).includes(slug);
}

/**
 * Get report type ID from wizard slug
 */
export function getReportTypeFromSlug(slug: string): ReportTypeId | null {
  const entry = Object.entries(REPORT_TYPE_WIZARD_MAPPING).find(([_, value]) => value === slug);
  return entry ? entry[0] as ReportTypeId : null;
}
