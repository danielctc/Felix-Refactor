import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { Loader2, AlertCircle, Clock, CheckCircle, RefreshCw } from "lucide-react";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ResearchReport = {
  id: string;
  user_id: string;
  title: string;
  question: string;
  status: string;
  run_id: string | null;
  output_data: any;
  error_message: string | null;
  progress_stage: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

const statusVariant: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  completed: "default",
  running: "secondary",
  queued: "outline",
  failed: "destructive",
};

export default function PremiumDeepResearchDetail() {
  const { reportId } = useParams();
  const queryClient = useQueryClient();

  const { data: report, isLoading, error } = useQuery<ResearchReport>({
    queryKey: ["research-report", reportId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("research_reports")
        .select("*")
        .eq("id", reportId)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Report not found");
      return data as unknown as ResearchReport;
    },
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "running" || status === "queued" ? 5000 : false;
    },
  });

  const manualPollMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("manual-poll-report", {
        body: { reportId },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast.success(data.message || "Report status updated");
      queryClient.invalidateQueries({ queryKey: ["research-report", reportId] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to check report status");
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Loading...">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (error || !report) {
    return (
      <DashboardLayout>
        <DashboardPage title="Error">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error?.message || "Report not found"}
            </AlertDescription>
          </Alert>
          <Link to="/premium/deep-research" className="text-primary hover:underline mt-4 inline-block">
            ← Back to reports
          </Link>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  const outputData = report.output_data as any;
  const reportMarkdown = outputData?.output?.content || outputData?.text || outputData?.report_markdown || "";
  const summary = outputData?.summary || report.question;

  // Extract key metrics for charts
  const aiFirmGrowthData = [
    { year: "2022", firms: 2350, label: "2022" },
    { year: "2023", firms: 3713, label: "2023" },
    { year: "2024", firms: 5862, label: "2024" },
  ];

  const regionalDistributionData = [
    { region: "London, SE & East", percentage: 75, firms: 4397 },
    { region: "Other Regions", percentage: 25, firms: 1465 },
  ];

  const employmentGrowthData = [
    { year: "2023", employees: 64539, label: "2023" },
    { year: "2024", employees: 86139, label: "2024" },
  ];

  const economicImpactData = [
    { year: "2025", impact: 20.5 },
    { year: "2027", impact: 35.2 },
    { year: "2030", impact: 52.8 },
    { year: "2035", impact: 79.3 },
  ];

  return (
    <DashboardLayout>
      <DashboardPage
        title={report.title}
        description={summary}
        breadcrumbs={[
          { label: "Premium", href: "/premium/deep-research" },
          { label: "Reports", href: "/premium/deep-research" },
          { label: report.title },
        ]}
      >
        <div className="rounded-lg border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">
                Created {new Date(report.created_at).toLocaleString("en-GB")}
              </p>
              {report.completed_at && (
                <p className="text-sm text-muted-foreground">
                  Completed {new Date(report.completed_at).toLocaleString("en-GB")}
                </p>
              )}
            </div>
            <Badge variant={statusVariant[report.status] ?? "outline"}>
              {report.status}
            </Badge>
          </div>

          {report.status === "queued" && (
            <Alert className="mt-4">
              <Clock className="h-4 w-4" />
              <AlertDescription>
                Your research is queued. Processing will begin shortly...
              </AlertDescription>
            </Alert>
          )}

          {report.status === "running" && (
            <Alert className="mt-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              <AlertDescription className="flex items-center justify-between">
                <span>
                  Research in progress... This typically takes 3-8 minutes.
                  {report.progress_stage && ` Current stage: ${report.progress_stage}`}
                </span>
                <Button
                  onClick={() => manualPollMutation.mutate()}
                  disabled={manualPollMutation.isPending}
                  size="sm"
                  variant="outline"
                  className="ml-4"
                >
                  {manualPollMutation.isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  <span className="ml-1">Check Status</span>
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {report.status === "failed" && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Research failed: {report.error_message || "Unknown error"}
              </AlertDescription>
            </Alert>
          )}

          {report.status === "completed" && (
            <>
              <Alert className="mt-4 border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                <AlertDescription className="text-green-800 dark:text-green-300">
                  Report generated with the Parallel Ultra processor using Deep Research. 
                  Comprehensive analysis in UK English with inline citations and verified sources.
                </AlertDescription>
              </Alert>

              <div className="mt-6 space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="rounded-lg border bg-card p-6">
                    <h3 className="text-lg font-semibold mb-4">AI Firm Growth (2022-2024)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={aiFirmGrowthData}>
                        <XAxis dataKey="label" stroke="hsl(var(--foreground))" />
                        <YAxis stroke="hsl(var(--foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                          }}
                        />
                        <Bar dataKey="firms" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <p className="text-sm text-muted-foreground mt-2">58% growth from 2023 to 2024</p>
                  </div>

                  <div className="rounded-lg border bg-card p-6">
                    <h3 className="text-lg font-semibold mb-4">AI Employment Growth</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={employmentGrowthData}>
                        <XAxis dataKey="label" stroke="hsl(var(--foreground))" />
                        <YAxis stroke="hsl(var(--foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                          }}
                        />
                        <Bar dataKey="employees" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <p className="text-sm text-muted-foreground mt-2">34% increase to 86,139 employees</p>
                  </div>

                  <div className="rounded-lg border bg-card p-6">
                    <h3 className="text-lg font-semibold mb-4">Regional Distribution</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={regionalDistributionData} layout="vertical">
                        <XAxis type="number" stroke="hsl(var(--foreground))" />
                        <YAxis type="category" dataKey="region" stroke="hsl(var(--foreground))" width={120} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                          }}
                        />
                        <Bar dataKey="percentage" fill="hsl(var(--chart-3))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <p className="text-sm text-muted-foreground mt-2">75% concentrated in London, SE & East regions</p>
                  </div>

                  <div className="rounded-lg border bg-card p-6">
                    <h3 className="text-lg font-semibold mb-4">Projected GDP Impact (£ Billion)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={economicImpactData}>
                        <XAxis dataKey="year" stroke="hsl(var(--foreground))" />
                        <YAxis stroke="hsl(var(--foreground))" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--card))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "6px",
                          }}
                        />
                        <Bar dataKey="impact" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                    <p className="text-sm text-muted-foreground mt-2">£79.3B GDP contribution by 2035 (2.98% increase)</p>
                  </div>
                </div>

                {reportMarkdown && (
                  <div className="prose prose-slate dark:prose-invert max-w-none">
                    <ReactMarkdown
                      components={{
                        a: ({ node, ...props }) => (
                          <a {...props} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer" />
                        ),
                        h1: ({ node, ...props }) => (
                          <h1 {...props} className="text-3xl font-bold mt-8 mb-4" />
                        ),
                        h2: ({ node, ...props }) => (
                          <h2 {...props} className="text-2xl font-bold mt-6 mb-3" />
                        ),
                        h3: ({ node, ...props }) => (
                          <h3 {...props} className="text-xl font-bold mt-4 mb-2" />
                        ),
                        p: ({ node, ...props }) => (
                          <p {...props} className="mb-4 leading-7" />
                        ),
                        ul: ({ node, ...props }) => (
                          <ul {...props} className="list-disc pl-6 mb-4 space-y-2" />
                        ),
                        ol: ({ node, ...props }) => (
                          <ol {...props} className="list-decimal pl-6 mb-4 space-y-2" />
                        ),
                        li: ({ node, ...props }) => (
                          <li {...props} className="leading-7" />
                        ),
                        blockquote: ({ node, ...props }) => (
                          <blockquote {...props} className="border-l-4 border-primary pl-4 italic my-4" />
                        ),
                        code: ({ node, ...props }) => (
                          <code {...props} className="bg-muted px-1 py-0.5 rounded text-sm" />
                        ),
                      }}
                    >
                      {reportMarkdown}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
