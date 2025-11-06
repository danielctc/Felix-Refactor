export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  detailLevel: "brief" | "balanced" | "comprehensive";
  chartDensity: number;
  theme: string;
}

export const REPORT_TEMPLATES: Record<string, ReportTemplate> = {
  executive: {
    id: "executive",
    name: "Executive Summary",
    description: "Concise overview for decision-makers",
    detailLevel: "brief",
    chartDensity: 5,
    theme: "professional",
  },
  standard: {
    id: "standard",
    name: "Standard Report",
    description: "Balanced analysis with comprehensive coverage",
    detailLevel: "balanced",
    chartDensity: 12,
    theme: "default",
  },
  "deep-dive": {
    id: "deep-dive",
    name: "Deep Dive Analysis",
    description: "Detailed technical evaluation",
    detailLevel: "comprehensive",
    chartDensity: 18,
    theme: "vibrant",
  },
};
