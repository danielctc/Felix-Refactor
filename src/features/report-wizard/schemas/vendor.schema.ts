import { z } from "zod";

export const vendorReportSchema = z.object({
  // Basic info
  reportName: z.string().min(1, "Report name is required"),
  vendorName: z.string().min(1, "Vendor name is required"),
  
  // Evaluation setup
  evaluationPurpose: z.enum(["new_purchase", "renewal", "competitive_intelligence", "due_diligence"]),
  focusAreas: z.array(z.string()).min(1, "Select at least 1 focus area"),
  
  // Context
  currentAlternatives: z.array(z.string()).optional(),
  dealStage: z.enum(["research", "evaluation", "negotiation", "renewal"]).optional(),
  contractValueMin: z.number().optional(),
  contractValueMax: z.number().optional(),
  
  // Report settings  
  tone: z.string().default("professional"),
  language: z.string().default("English"),
  timeframe: z.string().default("90"),
  
  // Advanced
  keyQuestions: z.string().optional(),
  additionalContext: z.string().optional(),
  isConfidential: z.boolean().default(false),
  maximumDetail: z.boolean().default(false),
  
  // Media
  videoUrl: z.string().optional(),
  
  // Display preferences
  themeMode: z.enum(["light", "dark"]).default("dark"),
  includedSections: z.array(z.string()).optional(),
  
  // Simplified customization fields
  detailLevel: z.enum(["brief", "balanced", "comprehensive"]).default("balanced"),
  chartDensity: z.number().min(3).max(20).default(10),
  audience: z.enum(["technical", "business", "executive"]).default("business"),
  theme: z.enum(["default", "professional", "vibrant"]).default("default"),
});

export type VendorReportFormValues = z.infer<typeof vendorReportSchema>;

export const EVALUATION_PURPOSES = [
  { value: "new_purchase", label: "New Purchase", description: "Evaluating for initial acquisition" },
  { value: "renewal", label: "Renewal Decision", description: "Deciding whether to renew contract" },
  { value: "competitive_intelligence", label: "Competitive Intelligence", description: "Understanding market position" },
  { value: "due_diligence", label: "Due Diligence", description: "Pre-acquisition or partnership analysis" },
];

export const FOCUS_AREAS = [
  { value: "product_capabilities", label: "Product Capabilities" },
  { value: "market_position", label: "Market Position" },
  { value: "financial_health", label: "Financial Health" },
  { value: "customer_satisfaction", label: "Customer Satisfaction" },
  { value: "innovation_roadmap", label: "Innovation & Roadmap" },
  { value: "pricing_roi", label: "Pricing & ROI" },
  { value: "security_compliance", label: "Security & Compliance" },
  { value: "support_training", label: "Support & Training" },
];

export const DEAL_STAGES = [
  { value: "research", label: "Research", description: "Initial exploration phase" },
  { value: "evaluation", label: "Evaluation", description: "Active evaluation and demos" },
  { value: "negotiation", label: "Negotiation", description: "Contract discussions" },
  { value: "renewal", label: "Renewal", description: "Existing customer renewal" },
];
