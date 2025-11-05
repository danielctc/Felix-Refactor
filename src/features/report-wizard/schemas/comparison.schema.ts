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
      "default",      // Blue, green, orange
      "professional", // Navy, teal, burgundy
      "vibrant",      // Bright colors
      "pastel",       // Soft colors
      "monochrome",   // Grays and blues
      "custom"        // User-defined
    ]).default("default"),
    chartType: z.enum(["v1", "v2"]).default("v2"),
    showGrid: z.boolean().default(true),
    showLegend: z.boolean().default(true),
    customColors: z.array(z.string()).optional(), // HSL color strings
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
    wordCount: z.enum(["standard", "extended", "maximum"]).default("standard"), // 3k, 6k, 10k
    contextDepth: z.enum(["normal", "deep", "exhaustive"]).default("normal"),
    chartCount: z.enum(["standard", "high", "maximum"]).default("standard"), // 6, 12, 20+
  }).optional(),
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
  // Core sections
  { value: "identity", label: "Identity", description: "Product name, version, URLs, release info" },
  { value: "scope_adoption", label: "Scope & Adoption", description: "Seats, users, tenants, deployment sizes" },
  { value: "pricing_costs", label: "Pricing & Costs (£)", description: "Per-user pricing, TCO, overages in GBP" },
  { value: "architecture_delivery", label: "Architecture & Delivery", description: "SaaS/self-hosted, tenancy, data residency" },
  { value: "system_requirements", label: "System Requirements", description: "OS, CPU, RAM, storage, browsers (self-hosted)" },
  
  // Performance & reliability
  { value: "performance", label: "Performance", description: "Latency (p50/p95), throughput, cold start" },
  { value: "reliability_recovery", label: "Reliability & Recovery", description: "SLA, MTTR, RTO, RPO, change failure rate" },
  { value: "scalability", label: "Scalability", description: "Max users/tenants, auto-scale rules" },
  { value: "storage", label: "Storage", description: "Max object size, versioning, lifecycle, backup" },
  
  // Security & compliance
  { value: "security", label: "Security", description: "MFA, SSO, encryption, KMS, audit logs" },
  { value: "compliance_data_protection", label: "Compliance & Data Protection", description: "ISO 27001, SOC 2, GDPR DPA, sub-processors" },
  { value: "privacy_governance", label: "Privacy & Governance", description: "Pseudonymisation, consent, access reviews" },
  
  // Integration & automation
  { value: "integration_apis", label: "Integration & APIs", description: "REST/GraphQL, auth, rate limits, webhooks" },
  { value: "observability", label: "Observability", description: "Logs, metrics, traces, retention, exports" },
  { value: "automation_tooling", label: "Automation & Tooling", description: "SDKs, CLI, Terraform, policy-as-code" },
  
  // Operations & support
  { value: "upgrades_lifecycle", label: "Upgrades & Lifecycle", description: "Release cadence, LTS windows, EOL dates" },
  { value: "support", label: "Support", description: "Hours, channels, response SLA, UK contacts" },
  { value: "training_content", label: "Training & Content", description: "Courses, certifications, docs, KB articles" },
  
  // Vendor & sustainability
  { value: "vendor_health", label: "Vendor Health", description: "Years trading, headcount, funding, uptime" },
  { value: "sustainability", label: "Sustainability", description: "Carbon data, power draw, e-waste plan" },
  { value: "accessibility_i18n", label: "Accessibility & i18n", description: "WCAG level, screen readers, languages, RTL" },
  
  // Legal & migration
  { value: "legal_contracts", label: "Legal & Contracts", description: "DPA, SCC, liability cap, termination notice" },
  { value: "migration", label: "Migration", description: "Source systems, time per 100 users, downtime" },
  { value: "exit", label: "Exit", description: "Export formats, tooling, time to export 1TB" },
  
  // Analysis & comparison
  { value: "risks_dependencies", label: "Risks & Dependencies", description: "Hard/soft dependencies, blockers, mitigations" },
  { value: "alternatives_complements", label: "Alternatives & Complements", description: "Alternative tech, complementary tools, partners" },
  { value: "sentiment_adoption_signals", label: "Sentiment & Adoption Signals", description: "Reddit/HN/GitHub, quotes, UK customer wins/losses" },
  
  // Visual design
  { value: "charts_images", label: "Charts & Images (Light/Dark)", description: "Palette, chart types, hero images, alt text" },
  
  // Legacy compatibility sections
  { value: "demo_availability", label: "Demo Availability", description: "Live demo and trial information" },
  { value: "key_metrics", label: "Key Metrics", description: "Performance indicators and benchmarks" },
  { value: "social_sentiment", label: "Social Sentiment", description: "Community feedback from Reddit and social media" },
  { value: "analyst_opinions", label: "Analyst Opinions", description: "Expert analysis and market research" },
  { value: "community_activity", label: "Community Activity", description: "GitHub stars, Stack Overflow activity" },
  { value: "customer_testimonials", label: "Customer Testimonials", description: "Real user experiences and reviews" },
  { value: "case_studies", label: "Case Studies", description: "Detailed implementation examples" },
];
