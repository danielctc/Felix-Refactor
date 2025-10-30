import { DashboardLayout } from "@/components/DashboardLayout";
import { C1Component } from "@/components/C1Component";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useParams } from "react-router-dom";

const mockReportData = {
  title: "Azure vs AWS for Regulated Workloads",
  summary:
    "Lovable Cloud analysed Azure and AWS for regulated UK workloads. Azure leads on regional compliance coverage and managed services. AWS offers stronger ecosystem breadth and developer tooling. Key actions: confirm landing zone guardrails, benchmark FinOps playbook, and schedule partner clinics for migration readiness.",
  sentiment: {
    score: 0.62,
    quotes: [
      {
        quote: "Azure's blueprint for FCA workloads saved our compliance sprint.",
        sentiment: "positive",
        source: "Reddit /r/uktech",
      },
      {
        quote: "AWS cost governance still needs tighter guardrails for bursty analytics.",
        sentiment: "negative",
        source: "Reddit /r/cloudcomputing",
      },
    ],
  },
  skills: {
    radar: [
      { name: "Cloud architecture", score: 80 },
      { name: "Kubernetes & platform", score: 65 },
      { name: "Security & compliance", score: 90 },
      { name: "Data / AI", score: 72 },
      { name: "FinOps", score: 58 },
    ],
  },
  costs: {
    currency: "£",
    total_cost: 48000,
    items: [
      { label: "£/user/month", amount: 45, period: "monthly" },
      { label: "£/1,000 requests", amount: 1.1, period: "per 1k" },
      { label: "3-year TCO band", amount: 3, period: "(Medium)" },
    ],
  },
  partners: {
    summary: "Shortlisted partners with fresh references in the last 90 days.",
    items: [
      {
        name: "CloudShift",
        offering: "Featured",
        category: "Migration",
        impact: "Azure landing zones + FCA compliance accelerator",
      },
      {
        name: "SecuriCore",
        offering: "Verified",
        category: "Security",
        impact: "Zero-trust controls and SIEM integration",
      },
    ],
  },
};

const Dashboard = () => {
  const { slug } = useParams();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold">{mockReportData.title}</h1>
              <Badge variant="outline">Comparison</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Slug: {slug} • Cached 30 days • Prompt version v1.4
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline">Save</Button>
            <Button variant="outline">Export PDF</Button>
            <Button variant="outline">Email summary</Button>
            <Button>Refresh build</Button>
          </div>
        </div>

        <C1Component data={mockReportData} />

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>KPIs</CardTitle>
              <CardDescription>Top-line metrics captured with each build.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground uppercase">Cache status</p>
                <p className="text-lg font-semibold">Fresh (built 2 hours ago)</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground uppercase">Build p95</p>
                <p className="text-lg font-semibold">4.7 seconds</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xs text-muted-foreground uppercase">Cache hit</p>
                <p className="text-lg font-semibold">82%</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
              <CardDescription>Next steps surfaced by the build.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="rounded-lg border p-3">
                <p className="font-medium">Align on landing zone guardrails</p>
                <p className="text-sm text-muted-foreground">Schedule a review with CloudShift's FCA blueprint.</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium">Benchmark FinOps controls</p>
                <p className="text-sm text-muted-foreground">Use AWS Cost Explorer to validate analytics workloads.</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="font-medium">Confirm partner clinics</p>
                <p className="text-sm text-muted-foreground">Book cloud cost clinic and security clinic next week.</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Metadata</CardTitle>
              <CardDescription>Prompt lineage and export history.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">Prompt version</p>
                <p>v1.4 • sha256 1a0d7…</p>
              </div>
              <Separator />
              <div>
                <p className="font-medium text-foreground">Last emailed</p>
                <p>Yesterday • Exec distribution</p>
              </div>
              <Separator />
              <div>
                <p className="font-medium text-foreground">Export history</p>
                <p>PDF (2 hours ago), JSON (2 hours ago)</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <p className="text-xs text-muted-foreground text-center">
          Guidance only — not a contract.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
