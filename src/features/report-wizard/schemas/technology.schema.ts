import { z } from "zod";

export const technologyReportSchema = z.object({
  // Basic info
  reportName: z.string().min(1, "Report name is required"),
  technologyName: z.string().min(1, "Technology name is required"),
  
  // Technology setup
  category: z.string().min(1, "Select a technology category"),
  deploymentModel: z.enum(["saas", "on_premise", "hybrid", "open_source"]),
  
  // Requirements
  integrationRequirements: z.array(z.string()).optional(),
  customIntegrations: z.string().optional(),
  complianceRequirements: z.array(z.string()).optional(),
  technicalStack: z.array(z.string()).optional(),
  
  // Migration
  hasMigration: z.boolean().default(false),
  currentSolution: z.string().optional(),
  dataVolume: z.string().optional(),
  migrationTimeline: z.string().optional(),
  
  // Report settings
  detailLevel: z.enum(["brief", "balanced", "comprehensive"]).default("balanced"),
  chartDensity: z.number().min(3).max(20).default(10),
  audience: z.enum(["technical", "business", "executive"]).default("business"),
  theme: z.enum(["default", "professional", "vibrant"]).default("default"),
  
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
});

export type TechnologyReportFormValues = z.infer<typeof technologyReportSchema>;

export const TECHNOLOGY_CATEGORIES = [
  {
    value: "cloud_infrastructure",
    label: "Cloud Infrastructure",
    subcategories: ["Compute", "Storage", "Networking", "Serverless", "Container Orchestration"],
  },
  {
    value: "saas",
    label: "SaaS Applications",
    subcategories: ["CRM", "ERP", "Marketing Automation", "HR & Payroll", "Project Management"],
  },
  {
    value: "development_tools",
    label: "Development Tools",
    subcategories: ["CI/CD", "Monitoring & Observability", "Testing", "Code Quality", "Version Control"],
  },
  {
    value: "data_analytics",
    label: "Data & Analytics",
    subcategories: ["Data Warehouse", "Business Intelligence", "Data Lake", "ETL/ELT", "Stream Processing"],
  },
  {
    value: "security",
    label: "Security & Identity",
    subcategories: ["Identity Management", "SIEM", "Endpoint Security", "Network Security", "Cloud Security"],
  },
  {
    value: "collaboration",
    label: "Collaboration & Productivity",
    subcategories: ["Team Chat", "Video Conferencing", "Document Management", "Email", "Intranet"],
  },
];

export const DEPLOYMENT_MODELS = [
  { value: "saas", label: "SaaS (Software as a Service)", description: "Cloud-hosted, managed by vendor" },
  { value: "on_premise", label: "On-Premise", description: "Self-hosted on your infrastructure" },
  { value: "hybrid", label: "Hybrid", description: "Mix of cloud and on-premise" },
  { value: "open_source", label: "Open Source", description: "Self-managed open source solution" },
];

export const INTEGRATION_OPTIONS = [
  "Salesforce",
  "Microsoft 365",
  "Google Workspace",
  "Slack",
  "Jira",
  "GitHub",
  "AWS",
  "Azure",
  "Snowflake",
  "Tableau",
];

export const COMPLIANCE_REQUIREMENTS = [
  { value: "gdpr", label: "GDPR", description: "EU data protection regulation" },
  { value: "hipaa", label: "HIPAA", description: "Healthcare data protection (US)" },
  { value: "soc2", label: "SOC 2", description: "Security and availability controls" },
  { value: "iso27001", label: "ISO 27001", description: "Information security management" },
  { value: "pci_dss", label: "PCI-DSS", description: "Payment card data security" },
  { value: "fedramp", label: "FedRAMP", description: "US federal cloud security" },
];

export const DATA_VOLUMES = [
  { value: "small", label: "< 1 TB", description: "Small dataset" },
  { value: "medium", label: "1-10 TB", description: "Medium dataset" },
  { value: "large", label: "10-100 TB", description: "Large dataset" },
  { value: "xlarge", label: "> 100 TB", description: "Very large dataset" },
];
