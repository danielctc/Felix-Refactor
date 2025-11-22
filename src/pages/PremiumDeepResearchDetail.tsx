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
import { ProcessReportChartsButton } from "@/components/ProcessReportChartsButton";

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
  const chartData = outputData?.chart_data || [];

  // Split markdown into sections for inline chart insertion
  const renderContentWithCharts = () => {
    if (!reportMarkdown) return null;

    // If no charts extracted, just render markdown normally
    if (!chartData || chartData.length === 0) {
      return (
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
      );
    }

    // Split by h2 headings to insert charts between sections
    const sections = reportMarkdown.split(/(?=^## )/m);
    const chartsPerSection = Math.ceil(chartData.length / Math.max(sections.length - 1, 1));
    let chartIndex = 0;
    
    return sections.map((section, sectionIndex) => {
      // Determine how many charts to show after this section
      const chartsToShow = [];
      const startIdx = chartIndex;
      const endIdx = Math.min(chartIndex + chartsPerSection, chartData.length);
      
      for (let i = startIdx; i < endIdx; i++) {
        if (chartData[i]) {
          chartsToShow.push(chartData[i]);
        }
      }
      chartIndex = endIdx;
      
      return (
        <div key={sectionIndex}>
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
              {section}
            </ReactMarkdown>
          </div>
          
          {chartsToShow.map((chart, idx) => (
            <div key={`${sectionIndex}-${idx}`} className="my-8 rounded-lg border-2 border-red-500 bg-card p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4 text-red-600 dark:text-red-400">{chart.title}</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chart.data} layout={chart.layout || 'horizontal'}>
                  {chart.layout === 'vertical' ? (
                    <>
                      <XAxis type="number" stroke="hsl(var(--foreground))" />
                      <YAxis 
                        type="category" 
                        dataKey={chart.xAxisKey} 
                        stroke="hsl(var(--foreground))" 
                        width={150}
                        tick={{ fontSize: 12 }}
                      />
                    </>
                  ) : (
                    <>
                      <XAxis dataKey={chart.xAxisKey} stroke="hsl(var(--foreground))" />
                      <YAxis stroke="hsl(var(--foreground))" />
                    </>
                  )}
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "2px solid #ef4444",
                      borderRadius: "6px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Bar 
                    dataKey={chart.dataKey} 
                    fill="#ef4444" 
                    radius={chart.layout === 'vertical' ? [0, 4, 4, 0] : [4, 4, 0, 0]} 
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ))}
        </div>
      );
    });
  };

  return (
    <DashboardLayout contentClassName="!p-0">
      <div className="bg-background p-4 md:p-8 min-h-screen">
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
            <div className="flex items-center gap-2">
              {report.status === "completed" && (
                <ProcessReportChartsButton 
                  reportId={report.id}
                  onSuccess={() => queryClient.invalidateQueries({ queryKey: ["research-report", reportId] })}
                />
              )}
              <Badge variant={statusVariant[report.status] ?? "outline"}>
                {report.status}
              </Badge>
            </div>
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
                  Report generated by Analyst CTC using Deep Research. 
                  Comprehensive analysis in UK English with inline citations and verified sources.
                </AlertDescription>
              </Alert>

              <div className="mt-6">
                {renderContentWithCharts()}
              </div>
            </>
          )}
        </div>
        </DashboardPage>
      </div>
    </DashboardLayout>
  );
}
