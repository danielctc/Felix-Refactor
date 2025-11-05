import type { ComparisonReportFormValues } from "./schemas/comparison.schema";
import type { VendorReportFormValues } from "./schemas/vendor.schema";
import type { TechnologyReportFormValues } from "./schemas/technology.schema";
import type { PracticeReportFormValues } from "./schemas/practice.schema";

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  reportType: "comparison" | "vendor" | "technology" | "practice";
  icon: string;
  values: Partial<ComparisonReportFormValues | VendorReportFormValues | TechnologyReportFormValues | PracticeReportFormValues>;
}

export const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: "saas-comparison",
    name: "SaaS Tool Comparison",
    description: "Compare multiple SaaS applications for your business needs",
    reportType: "comparison",
    icon: "Cloud",
    values: {
      dimensions: ["features", "pricing", "integration", "support"],
      audience: "business",
      detailLevel: "balanced",
      timeframe: "90",
    } as Partial<ComparisonReportFormValues>,
  },
  {
    id: "cloud-migration",
    name: "Cloud Migration Plan",
    description: "Evaluate cloud platforms for migration from on-premise",
    reportType: "technology",
    icon: "CloudUpload",
    values: {
      category: "cloud_infrastructure",
      deploymentModel: "saas",
      hasMigration: true,
      complianceRequirements: ["soc2"],
      audience: "technical",
      detailLevel: "comprehensive",
    } as Partial<TechnologyReportFormValues>,
  },
  {
    id: "security-audit",
    name: "Security Audit",
    description: "Comprehensive security tool evaluation",
    reportType: "technology",
    icon: "Shield",
    values: {
      category: "security",
      complianceRequirements: ["soc2", "iso27001"],
      focusAreas: ["security_compliance", "product_capabilities"],
      audience: "technical",
      detailLevel: "comprehensive",
    } as Partial<TechnologyReportFormValues>,
  },
  {
    id: "vendor-renewal",
    name: "Vendor Renewal Decision",
    description: "Evaluate whether to renew an existing vendor contract",
    reportType: "vendor",
    icon: "RefreshCw",
    values: {
      evaluationPurpose: "renewal",
      focusAreas: ["customer_satisfaction", "pricing_roi", "innovation_roadmap"],
      dealStage: "renewal",
      audience: "business",
      detailLevel: "balanced",
    } as Partial<VendorReportFormValues>,
  },
  {
    id: "new-vendor-purchase",
    name: "New Vendor Purchase",
    description: "Evaluate a new vendor for initial acquisition",
    reportType: "vendor",
    icon: "ShoppingCart",
    values: {
      evaluationPurpose: "new_purchase",
      focusAreas: ["product_capabilities", "market_position", "security_compliance", "support_training"],
      dealStage: "evaluation",
      audience: "mixed",
      detailLevel: "comprehensive",
    } as Partial<VendorReportFormValues>,
  },
  {
    id: "devops-maturity",
    name: "DevOps Maturity Assessment",
    description: "Assess and improve your DevOps practices",
    reportType: "practice",
    icon: "GitBranch",
    values: {
      practiceArea: "devops",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: ["speed", "quality"],
      implementationTimeline: "medium_term",
      successMetrics: ["deployment_frequency", "lead_time", "mttr"],
      audience: "technical",
      detailLevel: "comprehensive",
    } as Partial<PracticeReportFormValues>,
  },
  {
    id: "agile-transformation",
    name: "Agile Transformation",
    description: "Plan your organization's agile transformation journey",
    reportType: "practice",
    icon: "Zap",
    values: {
      practiceArea: "agile",
      maturityLevel: "ad_hoc",
      organizationSize: "smb",
      primaryChallenges: ["productivity", "collaboration"],
      implementationTimeline: "medium_term",
      audience: "business",
      detailLevel: "balanced",
    } as Partial<PracticeReportFormValues>,
  },
];

export function getTemplatesByType(reportType: string): ReportTemplate[] {
  return REPORT_TEMPLATES.filter(t => t.reportType === reportType);
}