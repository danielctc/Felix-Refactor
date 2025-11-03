import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { ReportSummaryCard } from "@/features/dashboards/c1/components/ReportSummaryCard";
import { SkillsRadarCard } from "@/features/dashboards/c1/components/SkillsRadarCard";
import { SentimentQuotesCard } from "@/features/dashboards/c1/components/SentimentQuotesCard";
import { CostBreakdownCard } from "@/features/dashboards/c1/components/CostBreakdownCard";
import { PartnersCard } from "@/features/dashboards/c1/components/PartnersCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

function AdminC1UIContent() {
  const { loading } = useRequireAdmin();

  if (loading) return null;

  const sampleSkillsData = [
    { name: "Cloud Architecture", score: 85 },
    { name: "Security", score: 92 },
    { name: "DevOps", score: 78 },
    { name: "Data Engineering", score: 88 },
    { name: "Cost Optimization", score: 75 },
    { name: "Automation", score: 90 },
  ];

  const sampleSentimentQuotes = [
    {
      quote: "Their cloud migration expertise saved us months of work and significantly reduced our costs.",
      sentiment: "positive" as const,
      source: "CTO, Fortune 500 Company",
    },
    {
      quote: "The security implementation was comprehensive and exceeded our compliance requirements.",
      sentiment: "positive" as const,
      source: "CISO, Healthcare Provider",
    },
    {
      quote: "Response time for critical issues needs improvement.",
      sentiment: "negative" as const,
      source: "DevOps Lead, Tech Startup",
    },
    {
      quote: "Great technical skills but documentation could be more detailed.",
      sentiment: "neutral" as const,
      source: "Engineering Manager",
    },
  ];

  const sampleCostItems = [
    { label: "Infrastructure", amount: 45000, period: "monthly" },
    { label: "Licensing", amount: 12000, period: "monthly" },
    { label: "Support & Maintenance", amount: 8500, period: "monthly" },
    { label: "Training", amount: 15000, period: "one-time" },
    { label: "Migration Services", amount: 75000, period: "one-time" },
  ];

  const samplePartners = [
    {
      id: "1",
      name: "CloudMasters Global",
      category: "Cloud Migration Specialist",
      offering: "End-to-end AWS cloud migration with zero-downtime guarantee",
      tier: "premier" as const,
      sponsored: true,
      verified_level: "platinum",
      domain_verified: true,
      updated_at: new Date().toISOString(),
      badges: ["AWS Premier Partner", "ISO 27001", "SOC 2 Type II"],
      tags: ["cloud-migration", "devops", "automation"],
      summary: "Leading cloud transformation partner with 500+ successful migrations",
      impact: "Reduced infrastructure costs by 40% and improved deployment speed by 10x",
      profile_link: "/partners/cloudmasters",
      clinic_link: "/book/cloudmasters",
    },
    {
      id: "2",
      name: "SecureCloud Enterprise",
      category: "Security & Compliance",
      offering: "Comprehensive cloud security assessment and implementation",
      tier: "premier" as const,
      sponsored: true,
      verified_level: "platinum",
      domain_verified: true,
      updated_at: new Date().toISOString(),
      badges: ["CISSP Certified", "Azure Security Specialty", "HITRUST"],
      tags: ["security", "compliance", "zero-trust"],
      summary: "Expert security consultancy specializing in cloud-native security",
      impact: "Achieved SOC 2 Type II certification in 6 months",
      profile_link: "/partners/securecloud",
      clinic_link: "/book/securecloud",
    },
  ];

  return (
    <DashboardPage title="C1 UI Components Showcase">
      <div className="space-y-8">
        {/* Header */}
        <Card>
          <CardHeader>
            <CardTitle>Crayon/C1 Component Library</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              This page showcases all the C1 (Crayon UI) components available in the system. Each component is
              displayed with sample data to demonstrate its functionality and styling.
            </p>
          </CardContent>
        </Card>

        <Separator />

        {/* Report Summary Card */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Report Summary Card</h2>
          <ReportSummaryCard
            title="Q4 Cloud Infrastructure Report"
            summary="This comprehensive report analyzes the current cloud infrastructure landscape, highlighting key trends in multi-cloud adoption, security posture improvements, and cost optimization strategies. The analysis covers 150+ enterprise implementations and identifies best practices for modern cloud operations."
            sentimentScore={8.5}
          />
        </div>

        <Separator />

        {/* Skills Radar Card */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Skills Radar Card</h2>
          <SkillsRadarCard data={sampleSkillsData} />
        </div>

        <Separator />

        {/* Sentiment Quotes Card */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Sentiment Quotes Card</h2>
          <SentimentQuotesCard quotes={sampleSentimentQuotes} />
        </div>

        <Separator />

        {/* Cost Breakdown Card */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Cost Breakdown Card</h2>
          <CostBreakdownCard items={sampleCostItems} total={155500} currency="$" />
        </div>

        <Separator />

        {/* Partners Card */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Partners Card</h2>
          <PartnersCard
            partners={samplePartners}
            summary="Strategic partners selected based on technical expertise, industry certifications, and proven track record in cloud transformation projects."
          />
        </div>

        <Separator />

        {/* Empty State Examples */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Empty State Examples</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <SkillsRadarCard data={[]} />
            <SentimentQuotesCard quotes={[]} />
            <CostBreakdownCard items={[]} total={0} currency="$" />
          </div>
        </div>
      </div>
    </DashboardPage>
  );
}

export default function AdminC1UI() {
  return (
    <DashboardLayout>
      <AdminC1UIContent />
    </DashboardLayout>
  );
}
