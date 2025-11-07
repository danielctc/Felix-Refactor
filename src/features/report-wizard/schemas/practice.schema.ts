import { z } from "zod";

export const practiceReportSchema = z.object({
  // Basic info
  reportName: z.string().min(1, "Report name is required"),
  practiceArea: z.string().min(1, "Practice area is required"),
  
  // Practice setup
  maturityLevel: z.enum(["ad_hoc", "developing", "defined", "managed", "optimized"]),
  organizationSize: z.enum(["startup", "smb", "mid_market", "enterprise", "global_enterprise"]),
  
  // Context
  primaryChallenges: z.array(z.string()).min(1, "Select at least 1 challenge"),
  implementationTimeline: z.enum(["immediate", "short_term", "medium_term", "long_term"]),
  successMetrics: z.array(z.string()).optional(),
  customMetrics: z.string().optional(),
  
  // Industry context
  industry: z.string().optional(),
  teamSize: z.number().optional(),
  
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
  
  // === AGILE ROLLOUT PLAN FIELDS ===
  // Conditional fields when practiceArea === "agile"
  projectName: z.string().optional(),
  projectObjective: z.string().optional(),
  scopeIn: z.array(z.string()).optional(),
  scopeOut: z.array(z.string()).optional(),
  targetStartDate: z.string().optional(),
  targetEndDate: z.string().optional(),
  stakeholders: z.array(z.string()).optional(),
  priorityFeatures: z.array(z.string()).optional(),
  nonfunctionalRequirements: z.array(z.string()).optional(),
  deploymentModel: z.enum(["saas", "self_hosted", "hybrid"]).optional(),
  budgetGbp: z.number().optional(),
  riskTolerance: z.enum(["low", "medium", "high"]).optional(),
  seedUrls: z.array(z.string()).optional(),
});

export type PracticeReportFormValues = z.infer<typeof practiceReportSchema>;

export const PRACTICE_AREAS = [
  { value: "devops", label: "DevOps & CI/CD", description: "Continuous integration and deployment practices" },
  { value: "agile", label: "Agile & Scrum", description: "Agile methodologies and sprint management" },
  { value: "security", label: "Security & Compliance", description: "Security frameworks and compliance practices" },
  { value: "data_governance", label: "Data Governance", description: "Data management and privacy practices" },
  { value: "change_management", label: "Change Management", description: "Organisational change and adoption" },
  { value: "cloud_migration", label: "Cloud Migration", description: "Moving workloads to the cloud" },
  { value: "incident_management", label: "Incident Management", description: "Incident response and resolution" },
  { value: "quality_assurance", label: "Quality Assurance", description: "Testing and quality practices" },
  { value: "api_management", label: "API Management", description: "API design and governance" },
  { value: "microservices", label: "Microservices", description: "Microservices architecture patterns" },
];

export const MATURITY_LEVELS = [
  {
    value: "ad_hoc",
    label: "Ad-hoc",
    level: 1,
    description: "Processes are unpredictable, reactive, and chaotic",
    characteristics: ["No formal processes", "Success depends on individuals", "Reactive problem-solving"],
  },
  {
    value: "developing",
    label: "Developing",
    level: 2,
    description: "Basic processes are in place but not fully documented",
    characteristics: ["Some repeatable processes", "Limited documentation", "Project-specific approaches"],
  },
  {
    value: "defined",
    label: "Defined",
    level: 3,
    description: "Processes are documented and standardized",
    characteristics: ["Documented standards", "Organisation-wide processes", "Formal training programs"],
  },
  {
    value: "managed",
    label: "Managed",
    level: 4,
    description: "Processes are measured and controlled",
    characteristics: ["Quantitative metrics", "Process performance tracked", "Data-driven decisions"],
  },
  {
    value: "optimized",
    label: "Optimized",
    level: 5,
    description: "Focus on continuous improvement and innovation",
    characteristics: ["Continuous optimisation", "Innovation enabled", "Industry leading practices"],
  },
];

export const ORGANIZATION_SIZES = [
  { value: "startup", label: "Startup", description: "1-50 employees" },
  { value: "smb", label: "Small/Medium Business", description: "51-500 employees" },
  { value: "mid_market", label: "Mid-Market", description: "501-5,000 employees" },
  { value: "enterprise", label: "Enterprise", description: "5,001-50,000 employees" },
  { value: "global_enterprise", label: "Global Enterprise", description: "50,000+ employees" },
];

export const PRIMARY_CHALLENGES = [
  { value: "scalability", label: "Scalability", icon: "TrendingUp" },
  { value: "security", label: "Security & Risk", icon: "Shield" },
  { value: "compliance", label: "Compliance & Governance", icon: "FileCheck" },
  { value: "productivity", label: "Team Productivity", icon: "Users" },
  { value: "cost", label: "Cost Optimisation", icon: "DollarSign" },
  { value: "speed", label: "Speed to Market", icon: "Zap" },
  { value: "quality", label: "Quality & Reliability", icon: "CheckCircle" },
  { value: "visibility", label: "Visibility & Monitoring", icon: "Eye" },
  { value: "collaboration", label: "Collaboration", icon: "MessageSquare" },
  { value: "skills", label: "Skills & Training", icon: "GraduationCap" },
];

export const IMPLEMENTATION_TIMELINES = [
  { value: "immediate", label: "Immediate (<30 days)", description: "Urgent need, quick wins required" },
  { value: "short_term", label: "Short-term (1-3 months)", description: "Near-term implementation planned" },
  { value: "medium_term", label: "Medium-term (3-6 months)", description: "Strategic initiative this year" },
  { value: "long_term", label: "Long-term (6-12 months)", description: "Part of annual roadmap" },
];

export const SUCCESS_METRICS = [
  { value: "deployment_frequency", label: "Deployment Frequency" },
  { value: "lead_time", label: "Lead Time for Changes" },
  { value: "mttr", label: "Mean Time to Recovery (MTTR)" },
  { value: "change_failure_rate", label: "Change Failure Rate" },
  { value: "customer_satisfaction", label: "Customer Satisfaction" },
  { value: "team_velocity", label: "Team Velocity" },
  { value: "defect_rate", label: "Defect Rate" },
  { value: "automation_coverage", label: "Automation Coverage" },
  { value: "infrastructure_cost", label: "Infrastructure Cost" },
  { value: "time_to_market", label: "Time to Market" },
];
