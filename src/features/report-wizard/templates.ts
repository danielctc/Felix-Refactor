export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  detailLevel: number;
  chartDensity: number;
  theme: string;
}

export const REPORT_TEMPLATES: Record<string, ReportTemplate> = {
  executive: {
    id: "executive",
    name: "Executive Summary",
    description: "Concise overview for decision-makers",
    detailLevel: 1000,
    chartDensity: 5,
    theme: "professional",
  },
  standard: {
    id: "standard",
    name: "Standard Report",
    description: "Balanced analysis with comprehensive coverage",
    detailLevel: 2500,
    chartDensity: 12,
    theme: "default",
  },
  "deep-dive": {
    id: "deep-dive",
    name: "Deep Dive Analysis",
    description: "Detailed technical evaluation",
    detailLevel: 4000,
    chartDensity: 18,
    theme: "vibrant",
  },
};
