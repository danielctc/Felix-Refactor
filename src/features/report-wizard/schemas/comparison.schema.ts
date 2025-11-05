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
  
  // Display preferences
  themeMode: z.enum(["light", "dark"]).default("dark"),
  includedSections: z.array(z.string()).optional(),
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

export const REPORT_SECTIONS = [
  { value: "demo_availability", label: "Demo Availability", description: "Live demo and trial information" },
  { value: "pricing_breakdown", label: "Pricing Breakdown", description: "Cost analysis and pricing tiers" },
  { value: "key_metrics", label: "Key Metrics", description: "Performance indicators and benchmarks" },
  { value: "social_sentiment", label: "Social Sentiment", description: "Community feedback from Reddit and social media" },
  { value: "analyst_opinions", label: "Analyst Opinions", description: "Expert analysis and market research" },
  { value: "community_activity", label: "Community Activity", description: "GitHub stars, Stack Overflow activity" },
  { value: "security_compliance", label: "Security & Compliance", description: "Security posture and certifications" },
  { value: "integration_ecosystem", label: "Integration Ecosystem", description: "Third-party integrations and APIs" },
  { value: "customer_testimonials", label: "Customer Testimonials", description: "Real user experiences and reviews" },
  { value: "case_studies", label: "Case Studies", description: "Detailed implementation examples" },
  { value: "technical_specifications", label: "Technical Specifications", description: "Architecture and technical details" },
];
