import { useMemo } from "react";
import { useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";

const mockReport = {
  id: "rep-1",
  title: "UK EV market outlook 2026",
  status: "complete",
  summary: "Charging network expansion will accelerate through 2026 with policy incentives favouring rapid deployment.",
  markdown:
    "## Market size\n\n- Battery electric vehicle registrations rose sharply in 2025.\n- Fleet electrification is led by delivery firms and municipal services.\n\n## Investment view\n\n- Infrastructure funding is concentrating on the Midlands and South East.\n- Battery supply remains the key risk, but local plants are planned.\n\n## Recommended actions\n\n1. Prioritise partnerships with grid operators.\n2. Target investors with net-zero mandates.",
  charts: [
    {
      title: "Projected UK EV registrations",
      type: "bar",
      labels: ["2024", "2025", "2026"],
      values: [320000, 480000, 650000],
    },
  ],
  date: "2025-11-20",
};

const statusVariant: Record<string, "default" | "secondary" | "outline"> = {
  complete: "default",
  running: "secondary",
  queued: "outline",
};

export default function PremiumDeepResearchDetail() {
  const { reportId } = useParams();
  const report = useMemo(() => mockReport, [reportId]);

  return (
    <DashboardLayout>
      <DashboardPage
        title={report.title}
        description={report.summary}
        breadcrumbs={[
          { label: "Premium", href: "/premium/deep-research" },
          { label: "Reports", href: "/premium/deep-research" },
          { label: report.title },
        ]}
      >
        <div className="rounded-lg border border-slate-200 bg-white/70 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-600">{new Date(report.date).toLocaleString("en-GB")}</p>
            </div>
            <Badge variant={statusVariant[report.status] ?? "outline"}>{report.status}</Badge>
          </div>
          <div className="mt-4 rounded-md border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            Report generated with the Parallel Ultra processor. Narrative and charts are optimised for UK English readers.
          </div>
          <div className="prose prose-slate mt-6 max-w-none">
            <ReactMarkdown>{report.markdown}</ReactMarkdown>
          </div>
          <div className="mt-6 space-y-6">
            {report.charts.map((chart) => (
              <div key={chart.title} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="text-sm font-semibold text-slate-900">{chart.title}</h3>
                <div className="mt-3 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chart.labels.map((label, index) => ({ label, value: chart.values[index] }))}
                    >
                      <XAxis dataKey="label" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#4f46e5" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
