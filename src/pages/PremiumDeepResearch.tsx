import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";

const reports = [
  {
    id: "rep-1",
    title: "UK EV market outlook 2026",
    status: "complete",
    summary:
      "An overview of vehicle adoption, charging infrastructure expansion, and investor sentiment across the United Kingdom.",
    date: "2025-11-20",
  },
  {
    id: "rep-2",
    title: "European heat pump competition",
    status: "running",
    summary: "Analysis in progress with focus on manufacturing capacity and subsidy changes.",
    date: "2025-11-21",
  },
];

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  complete: "default",
  running: "secondary",
  queued: "outline",
};

export default function PremiumDeepResearch() {
  const canUseProduct = true;

  return (
    <DashboardLayout>
      <DashboardPage
        title="Deep research"
        description="Premium ultra-processor research reports with chart-ready outputs."
        breadcrumbs={[
          { label: "Premium", href: "/premium/deep-research" },
          { label: "Reports" },
        ]}
      >
        {!canUseProduct && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-800">
            Upgrade to premium to request new research reports.
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {reports.map((report) => (
            <div key={report.id} className="rounded-lg border border-slate-200 bg-white/70 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{report.title}</h3>
                  <p className="text-sm text-slate-600">{report.summary}</p>
                </div>
                <Badge variant={statusVariant[report.status] ?? "outline"}>{report.status}</Badge>
              </div>
              <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                <span>Created {new Date(report.date).toLocaleDateString("en-GB")}</span>
                <Link
                  to={`/premium/deep-research/${report.id}`}
                  className="text-indigo-600 hover:text-indigo-800"
                >
                  Open report
                </Link>
              </div>
            </div>
          ))}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
