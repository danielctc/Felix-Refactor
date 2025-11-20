import { Link } from "react-router-dom";
import { FileText, Zap, TrendingUp } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { ReportsGrid } from "@/features/reports/ReportsGrid";
import { useWizardTemplates } from "@/features/custom-wizards";
import { useNavigate } from "react-router-dom";
import { REPORT_TYPE_WIZARD_MAPPING } from "@/features/report-wizard/reportTypeWizardMapping";

const MAIN_REPORT_TYPES = [
  {
    id: "comparison",
    name: "Comparison Report",
    description: "Compare multiple technologies, vendors, or solutions side-by-side with detailed analysis.",
    examples: ["Tech Stack Comparison", "Vendor Selection", "Platform Evaluation"],
    slug: REPORT_TYPE_WIZARD_MAPPING.comparison
  },
  {
    id: "vendor",
    name: "Vendor Assessment",
    description: "Deep dive into a specific vendor's capabilities, market position, and offerings.",
    examples: ["Vendor Due Diligence", "Partner Evaluation", "Supplier Analysis"],
    slug: REPORT_TYPE_WIZARD_MAPPING.vendor
  },
  {
    id: "technology",
    name: "Technology Analysis",
    description: "Comprehensive analysis of a technology, including adoption trends and recommendations.",
    examples: ["Tech Feasibility", "Adoption Readiness", "Technology Roadmap"],
    slug: REPORT_TYPE_WIZARD_MAPPING.technology
  },
  {
    id: "practice",
    name: "Practice Assessment",
    description: "Evaluate business practices, processes, and methodologies for optimization.",
    examples: ["Process Audit", "Practice Maturity", "Capability Assessment"],
    slug: REPORT_TYPE_WIZARD_MAPPING.practice
  }
];

function MyReportsContent() {
  const navigate = useNavigate();
  const { data: allFeaturedTemplates = [], isPending: loadingTemplates } = useWizardTemplates({
    featured_only: true,
    sort_by: 'featured'
  });
  
  // Limit to 6 templates
  const featuredTemplates = allFeaturedTemplates.slice(0, 6);

  const handleReportTypeClick = (slug: string) => {
    navigate(`/reports/new?wizardSlug=${slug}`);
  };

  const handleTemplateClick = (template: any) => {
    navigate(`/reports/new?wizardSlug=${template.slug}`);
  };

  return (
    <DashboardPage
      title="My Reports"
      description="Create guided reports, use quick start templates, or view your generated reports"
    >
      <div className="space-y-12">
        {/* Section 1: Guided Report Builds */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold">Guided Report Builds</h2>
            </div>
            <p className="text-muted-foreground">
              Start with our four main report types for comprehensive analysis
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {MAIN_REPORT_TYPES.map((type) => (
              <ReportTypeCard
                key={type.id}
                id={type.id}
                name={type.name}
                description={type.description}
                examples={type.examples}
                onClick={() => handleReportTypeClick(type.slug)}
              />
            ))}
          </div>
        </section>

        {/* Section 2: Quick Start Templates */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-5 w-5 text-warning" />
              <h2 className="text-2xl font-bold">Quick Start Templates</h2>
            </div>
            <p className="text-muted-foreground">
              Popular wizard templates to get started quickly
            </p>
          </div>
          {loadingTemplates ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-5 bg-muted rounded w-3/4" />
                    <div className="h-4 bg-muted rounded w-full mt-2" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-10 bg-muted rounded" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : featuredTemplates.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {featuredTemplates.map((template) => (
                <ReportTemplateCard
                  key={template.id}
                  title={template.name}
                  description={template.description}
                  type="custom-wizard"
                  reportType={template.wizard_type}
                  iconName={template.icon_name}
                  tags={template.tags}
                  isFeatured={template.is_featured}
                  onClick={() => handleTemplateClick(template)}
                  template={template}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Zap className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  No featured templates available yet
                </p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Section 3: Your Generated Reports */}
        <section>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-5 w-5 text-accent" />
              <h2 className="text-2xl font-bold">Your Generated Reports</h2>
            </div>
            <p className="text-muted-foreground">
              View, manage, and export your previously generated reports
            </p>
          </div>
          <ReportsGrid />
        </section>
      </div>
    </DashboardPage>
  );
}

export default function MyReports() {
  return (
    <DashboardLayout>
      <MyReportsContent />
    </DashboardLayout>
  );
}
