export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  tone: number; // 0-100 scale: Simple (0-33) | Balanced (34-66) | Technical (67-100)
  theme: string;
}

// All reports now use a single tone slider from simple to technical
export const REPORT_TEMPLATES: Record<string, ReportTemplate> = {
  detailed: {
    id: "detailed",
    name: "Comprehensive Report",
    description: "Detailed analysis with extensive charts and insights",
    tone: 70, // Technical by default
    theme: "default",
  },
};
