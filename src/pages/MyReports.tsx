import { Link } from "react-router-dom";
import { FileText, Zap, TrendingUp } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";
import { ReportsGrid } from "@/features/reports/ReportsGrid";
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

  const handleReportTypeClick = (slug: string) => {
    navigate(`/reports/new?wizardSlug=${slug}`);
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
