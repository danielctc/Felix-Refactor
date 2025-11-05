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
  audience: z.string().default("technical"),
  tone: z.string().default("professional"),
  language: z.string().default("English"),
  detailLevel: z.enum(["concise", "balanced", "comprehensive"]).default("balanced"),
  timeframe: z.string().default("90"),
  
  // Advanced
  keyQuestions: z.string().optional(),
  additionalContext: z.string().optional(),
  isConfidential: z.boolean().default(false),
  
  // Media
  videoUrl: z.string().optional(),
  
  // Display preferences
  themeMode: z.enum(["light", "dark"]).default("dark"),
  includedSections: z.array(z.string()).optional(),
  
  // Advanced customization
  layout: z.object({
    density: z.enum(["compact", "comfortable", "spacious"]).default("comfortable"),
    columnCount: z.enum(["single", "two-column", "auto"]).default("auto"),
    cardStyle: z.enum(["minimal", "elevated", "bordered", "glass"]).default("elevated"),
    maxWidth: z.enum(["default", "wide", "full"]).default("default"),
  }).optional(),
  
  typography: z.object({
    headingFont: z.string().default("Sora"),
    bodyFont: z.string().default("Inter"),
    monoFont: z.string().default("Fira Code"),
    scale: z.enum(["small", "medium", "large"]).default("medium"),
    headingWeight: z.enum(["normal", "semibold", "bold"]).default("semibold"),
  }).optional(),
  
  chartStyle: z.object({
    colorPalette: z.enum([
      "default",
      "professional",
      "vibrant",
      "pastel",
      "monochrome",
      "custom"
    ]).default("default"),
    chartType: z.enum(["v1", "v2"]).default("v2"),
    showGrid: z.boolean().default(true),
    showLegend: z.boolean().default(true),
    customColors: z.array(z.string()).optional(),
  }).optional(),
  
  components: z.object({
    showMiniCards: z.boolean().default(true),
    showAccordions: z.boolean().default(true),
    showTables: z.boolean().default(true),
    showQuotes: z.boolean().default(true),
    showBadges: z.boolean().default(true),
    maxChartsPerSection: z.number().min(1).max(10).default(3),
  }).optional(),
  
  maxDetailLevel: z.object({
    wordCount: z.enum(["standard", "extended", "maximum"]).default("standard"),
    contextDepth: z.enum(["normal", "deep", "exhaustive"]).default("normal"),
    chartCount: z.enum(["standard", "high", "maximum"]).default("standard"),
  }).optional(),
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
