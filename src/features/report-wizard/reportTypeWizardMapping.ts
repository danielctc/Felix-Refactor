/**
 * Maps legacy report types to their corresponding wizard slugs
 * This enables the transition from hardcoded forms to dynamic wizards
 */
export const REPORT_TYPE_WIZARD_MAPPING: Record<string, string> = {
  comparison: "comparison-report",
  vendor: "vendor-assessment-comprehensive",
  technology: "technology-evaluation-comprehensive",
  practice: "practice-report-comprehensive",
};

/**
 * Get wizard slug for a given report type
 */
export function getWizardSlugForReportType(reportType: string): string | null {
  return REPORT_TYPE_WIZARD_MAPPING[reportType] || null;
}
