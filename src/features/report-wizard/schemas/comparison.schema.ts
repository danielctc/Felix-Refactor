import { z } from "zod";

export const comparisonReportSchema = z.object({
  // Basic info
  reportName: z.string().min(1, "Report name is required"),
  entities: z.array(z.string()).min(2, "Select at least 2 entities to compare"),
  
  // Comparison setup
  dimensions: z.array(z.string()).min(1, "Select at least 1 comparison dimension"),
  budgetMin: z.number().optional(),
  budgetMax: z.number().optional(),
  
  // Context
  industry: z.string().optional(),
  teamSize: z.enum(["small", "medium", "large", "enterprise"]).optional(),
  timeframe: z.string().default("90"),
  
  // Report settings
  audience: z.string().default("technical"),
  tone: z.string().default("professional"),
  language: z.string().default("English"),
  detailLevel: z.enum(["concise", "balanced", "comprehensive"]).default("balanced"),
  
  // Advanced
  keyQuestions: z.string().optional(),
  additionalContext: z.string().optional(),
  isConfidential: z.boolean().default(false),
  
  // Media
  videoUrl: z.string().optional(),
});

export type ComparisonReportFormValues = z.infer<typeof comparisonReportSchema>;

export const COMPARISON_DIMENSIONS = [
  { value: "features", label: "Features & Capabilities" },
  { value: "pricing", label: "Pricing & Cost" },
  { value: "performance", label: "Performance" },
  { value: "security", label: "Security & Compliance" },
  { value: "support", label: "Support & Documentation" },
  { value: "integration", label: "Integration & Compatibility" },
  { value: "scalability", label: "Scalability" },
  { value: "usability", label: "Ease of Use" },
];

export const TEAM_SIZES = [
  { value: "small", label: "Small (1-10)" },
  { value: "medium", label: "Medium (11-100)" },
  { value: "large", label: "Large (100-1000)" },
  { value: "enterprise", label: "Enterprise (1000+)" },
];

export const INDUSTRIES = [
  "Technology",
  "Healthcare",
  "Finance",
  "Retail",
  "Manufacturing",
  "Education",
  "Government",
  "Other",
];
