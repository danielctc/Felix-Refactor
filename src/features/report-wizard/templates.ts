export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  detailLevel: "comprehensive";
  chartDensity: number;
  theme: string;
}

// All reports now use comprehensive detail level by default
export const REPORT_TEMPLATES: Record<string, ReportTemplate> = {
  detailed: {
    id: "detailed",
    name: "Comprehensive Report",
    description: "Detailed analysis with extensive charts and insights",
    detailLevel: "comprehensive",
    chartDensity: 18,
    theme: "default",
  },
};
