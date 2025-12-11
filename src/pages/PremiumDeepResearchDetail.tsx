import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import { Loader2, AlertCircle, Clock, CheckCircle, RefreshCw, Edit, FileText } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { fixMarkdownTables } from "@/lib/fixMarkdownTables";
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
import { ReportPublicToggle } from "@/features/reports/ReportPublicToggle";
import { DeepResearchEditDialog } from "@/features/reports/DeepResearchEditDialog";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import {
  Line,
  LineChart,
  Area,
  AreaChart,
  Pie,
  PieChart,
  Cell,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Scatter,
  ScatterChart,
  Legend,
} from "recharts";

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
  is_public?: boolean;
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
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { isAdmin } = useRequireAdmin({ redirectTo: null });

  // Get current user session
  const { data: session } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      return session;
    },
  });

  const { data: report, isLoading, error } = useQuery<ResearchReport>({
    queryKey: ["research-report", reportId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("research_reports")
        .select("*, is_public")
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

  // Check if current user is the owner
  const isOwner = session?.user?.id === report?.user_id;
  const isReadOnly = report?.is_public && !isOwner;

  // Auto-generate charts on page load if they don't exist
  const autoGenerateChartsMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("process-report-charts", {
        body: { reportId },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["research-report", reportId] });
    },
  });

  useEffect(() => {
    const outputData = report?.output_data as any;
    const chartData = outputData?.chart_data || outputData?.chartDataPoints || [];
    const shouldAutoGenerate = 
      report?.status === "completed" && 
      chartData.length === 0 && 
      !autoGenerateChartsMutation.isPending &&
      !autoGenerateChartsMutation.isSuccess;

    if (shouldAutoGenerate) {
      autoGenerateChartsMutation.mutate();
    }
  }, [report?.status, report?.output_data]);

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

  // Split markdown into main content and citations - MUST be before early returns to avoid hooks order issue
  const { mainContent, citationsContent, citationCount, reportMarkdown } = useMemo(() => {
    const outputData = report?.output_data as any;
    const rawMarkdown = outputData?.output?.content || outputData?.text || outputData?.report_markdown || outputData?.markdown || "";
    const markdown = fixMarkdownTables(rawMarkdown);
    
    if (!markdown) return { mainContent: '', citationsContent: '', citationCount: 0, reportMarkdown: '' };
    
    // Find citations section (## References, ## Sources, ## Citations, ## Bibliography)
    const citationsMatch = markdown.match(/\n(#{1,2}\s*(References|Sources|Citations|Bibliography)[\s\S]*)/i);
    
    if (citationsMatch) {
      const citationsStart = markdown.indexOf(citationsMatch[1]);
      const main = markdown.substring(0, citationsStart).trim();
      const citations = citationsMatch[1].trim();
      
      // Count citations (numbered items like [1], [2], etc. or list items)
      const citationMatches = citations.match(/\[\d+\]|\d+\.\s+http|^\s*-\s+http/gm);
      const count = citationMatches ? citationMatches.length : 0;
      
      return { mainContent: main, citationsContent: citations, citationCount: count, reportMarkdown: markdown };
    }
    
    return { mainContent: markdown, citationsContent: '', citationCount: 0, reportMarkdown: markdown };
  }, [report?.output_data]);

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
  const summary = outputData?.summary || report.question;
  const chartData = outputData?.chart_data || outputData?.chartDataPoints || [];
  
  // Debug logging
  console.log('Report output_data structure:', {
    hasChartData: !!outputData?.chart_data,
    hasChartDataPoints: !!outputData?.chartDataPoints,
    chartDataLength: chartData.length,
    sampleChart: chartData[0]
  });

  const CHART_COLORS = [
    "#ef4444",
    "#dc2626",
    "#b91c1c",
    "#991b1b",
    "#7f1d1d",
  ];

  const renderChart = (chart: any) => {
    const tooltipStyle = {
      backgroundColor: "hsl(var(--card))",
      border: "2px solid #ef4444",
      borderRadius: "8px",
      color: "hsl(var(--foreground))",
      padding: "12px",
    };

    switch(chart.type) {
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <LineChart data={chart.data}>
              <XAxis dataKey={chart.xAxisKey} stroke="hsl(var(--foreground))" />
              <YAxis stroke="hsl(var(--foreground))" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Line 
                type="monotone" 
                dataKey={chart.dataKey} 
                stroke={CHART_COLORS[0]}
                strokeWidth={2}
                dot={{ fill: CHART_COLORS[0] }}
              />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={chart.data}>
              <XAxis dataKey={chart.xAxisKey} stroke="hsl(var(--foreground))" />
              <YAxis stroke="hsl(var(--foreground))" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Area 
                type="monotone" 
                dataKey={chart.dataKey} 
                stroke={CHART_COLORS[0]}
                fill={CHART_COLORS[0]}
                fillOpacity={0.6}
              />
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={chart.data}
                dataKey={chart.dataKey}
                nameKey={chart.xAxisKey}
                cx="50%"
                cy="50%"
                outerRadius={120}
                label
              >
                {chart.data.map((_: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'radar':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <RadarChart data={chart.data}>
              <PolarGrid stroke="hsl(var(--border))" />
              <PolarAngleAxis dataKey={chart.xAxisKey} stroke="hsl(var(--foreground))" />
              <PolarRadiusAxis stroke="hsl(var(--foreground))" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Radar 
                name={chart.title} 
                dataKey={chart.dataKey} 
                stroke={CHART_COLORS[0]}
                fill={CHART_COLORS[0]}
                fillOpacity={0.6}
              />
            </RadarChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={350}>
            <ScatterChart>
              <XAxis 
                type="number" 
                dataKey={chart.xAxisKey} 
                stroke="hsl(var(--foreground))" 
                name={chart.xAxisKey}
              />
              <YAxis 
                type="number" 
                dataKey={chart.dataKey} 
                stroke="hsl(var(--foreground))" 
                name={chart.dataKey}
              />
              <Tooltip 
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={tooltipStyle}
              />
              <Legend />
              <Scatter 
                name={chart.title}
                data={chart.data} 
                fill={CHART_COLORS[0]}
              />
            </ScatterChart>
          </ResponsiveContainer>
        );

      default: // bar
        return (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chart.data} layout={chart.layout || 'horizontal'}>
              {chart.layout === 'vertical' ? (
                <>
                  <XAxis type="number" stroke="hsl(var(--foreground))" />
                  <YAxis 
                    type="category" 
                    dataKey={chart.xAxisKey} 
                    stroke="hsl(var(--foreground))" 
                    width={180}
                    tick={{ fontSize: 13 }}
                  />
                </>
              ) : (
                <>
                  <XAxis dataKey={chart.xAxisKey} stroke="hsl(var(--foreground))" />
                  <YAxis stroke="hsl(var(--foreground))" />
                </>
              )}
              <Tooltip contentStyle={tooltipStyle} />
              <Bar 
                dataKey={chart.dataKey} 
                fill={CHART_COLORS[0]}
                radius={chart.layout === 'vertical' ? [0, 6, 6, 0] : [6, 6, 0, 0]} 
              />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };


  // Helper to render markdown with custom components
  const renderMarkdown = (content: string, isCitations: boolean = false) => (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={{
        a: ({ node, children, href, ...props }) => {
          const isReferenceLink = href && (href.includes('http') || href.includes('www'));
          return (
            <a 
              {...props} 
              href={href}
              className={isReferenceLink || isCitations
                ? "!text-[10px] !font-normal !not-italic !text-muted-foreground/50 hover:!text-muted-foreground hover:underline break-all" 
                : "text-primary hover:underline font-medium"
              } 
              target="_blank" 
              rel="noopener noreferrer"
            >{children}</a>
          );
        },
        h1: ({ node, children, ...props }) => {
          const text = String(children || '');
          const isReferences = /references|sources|citations|bibliography/i.test(text);
          return isReferences 
            ? <h1 {...props} className="text-xs font-medium mt-2 mb-1 text-muted-foreground/70 uppercase tracking-wide">{children}</h1>
            : <h1 {...props} className="text-3xl font-bold mt-8 mb-4 text-foreground border-b pb-2">{children}</h1>;
        },
        h2: ({ node, children, ...props }) => {
          const text = String(children || '');
          const isReferences = /references|sources|citations|bibliography/i.test(text);
          return isReferences 
            ? <h2 {...props} className="text-xs font-medium mt-2 mb-1 text-muted-foreground/70 uppercase tracking-wide">{children}</h2>
            : <h2 {...props} className="text-2xl font-bold mt-6 mb-3 text-foreground">{children}</h2>;
        },
        h3: ({ node, ...props }) => (
          <h3 {...props} className="text-xl font-semibold mt-4 mb-2 text-foreground" />
        ),
        h4: ({ node, ...props }) => (
          <h4 {...props} className="text-lg font-semibold mt-3 mb-2 text-foreground" />
        ),
        p: ({ node, children, ...props }) => {
          const text = String(children || '');
          const isReferenceItem = /^\[\d+\]/.test(text.trim()) || /^https?:\/\//.test(text.trim()) || isCitations;
          return (
            <p {...props} className={isReferenceItem 
              ? "mb-1 text-xs leading-tight text-muted-foreground/60 break-all" 
              : "mb-4 leading-relaxed text-foreground/90"
            }>{children}</p>
          );
        },
        ul: ({ node, ...props }) => (
          <ul {...props} className={isCitations 
            ? "list-disc pl-4 mb-2 space-y-0.5 text-muted-foreground/60" 
            : "list-disc pl-6 mb-4 space-y-1 text-foreground/90"
          } />
        ),
        ol: ({ node, children, ...props }) => {
          const childText = String(children || '');
          const looksLikeReferences = /https?:\/\/|www\.|\.com|\.org|\.net/i.test(childText) || isCitations;
          return (
            <ol {...props} className={looksLikeReferences 
              ? "!list-decimal !pl-4 !mb-2 !space-y-0 !text-[10px] !text-muted-foreground/50" 
              : "list-decimal pl-6 mb-4 space-y-1 text-foreground/90"
            }>{children}</ol>
          );
        },
        li: ({ node, children, ...props }) => {
          const text = String(children || '');
          const isReferenceItem = /https?:\/\/|www\.|\.com|\.org|\.net|\[\d+\]/i.test(text) || isCitations;
          return (
            <li {...props} className={isReferenceItem 
              ? "!text-[10px] !leading-tight !text-muted-foreground/50 !font-normal !not-italic break-all !mb-0.5" 
              : "leading-relaxed"
            }>{children}</li>
          );
        },
        blockquote: ({ node, ...props }) => (
          <blockquote {...props} className="border-l-4 border-primary bg-muted/50 pl-4 py-2 my-4 italic" />
        ),
        code: ({ node, ...props }) => (
          <code {...props} className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" />
        ),
        pre: ({ node, ...props }) => (
          <pre {...props} className="bg-muted p-4 rounded-lg my-4 overflow-x-auto" />
        ),
        table: ({ node, ...props }) => (
          <div className="overflow-x-auto my-6">
            <table {...props} className="min-w-full divide-y divide-border" />
          </div>
        ),
        thead: ({ node, ...props }) => (
          <thead {...props} className="bg-muted" />
        ),
        tbody: ({ node, ...props }) => (
          <tbody {...props} className="bg-card divide-y divide-border" />
        ),
        tr: ({ node, ...props }) => (
          <tr {...props} className="hover:bg-muted/50 transition-colors" />
        ),
        th: ({ node, ...props }) => (
          <th {...props} className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" />
        ),
        td: ({ node, ...props }) => (
          <td {...props} className="px-6 py-4 text-sm text-foreground/90" />
        ),
        hr: ({ node, ...props }) => (
          <hr {...props} className="my-6 border-border" />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );

  // Split markdown into sections and distribute charts intelligently
  const renderContentWithCharts = () => {
    if (!mainContent) return null;

    // If no charts extracted, just render markdown normally
    if (!chartData || chartData.length === 0) {
      return (
        <>
          <div className="prose prose-slate dark:prose-invert max-w-none">
            {renderMarkdown(mainContent)}
          </div>
          {citationsContent && (
            <Accordion type="single" collapsible className="mt-8 border rounded-lg">
              <AccordionItem value="citations" className="border-0">
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50 text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm font-medium">Sources & References</span>
                    {citationCount > 0 && (
                      <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{citationCount}</span>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <div className="prose prose-slate dark:prose-invert max-w-none">
                    {renderMarkdown(citationsContent, true)}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </>
      );
    }

    // Split by H2 headings to get major sections
    const sections = mainContent.split(/(?=^## )/m).filter(s => s.trim());
    let chartIndex = 0;
    
    const contentElements = sections.map((section, sectionIndex) => {
      // Split section into paragraphs for chart insertion
      const paragraphs = section.split(/\n\n+/).filter(p => p.trim());
      const hasHeading = paragraphs[0]?.startsWith('##');
      
      // More aggressive chart distribution - insert after every 2-3 paragraphs
      const chartInterval = 2; // Insert chart every 2 paragraphs
      const chartsForSection = Math.ceil(paragraphs.length / chartInterval);
      
      const elements: JSX.Element[] = [];
      let localChartCount = 0;
      
      paragraphs.forEach((paragraph, pIndex) => {
        // Render the paragraph
        elements.push(
          <div key={`p-${sectionIndex}-${pIndex}`} className="prose prose-slate dark:prose-invert max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw]}
              components={{
                a: ({ node, children, href, ...props }) => {
                  const isReferenceLink = href && (href.includes('http') || href.includes('www'));
                  return (
                    <a 
                      {...props} 
                      href={href}
                      className={isReferenceLink 
                        ? "!text-[10px] !font-normal !not-italic !text-muted-foreground/50 hover:!text-muted-foreground hover:underline break-all" 
                        : "text-primary hover:underline font-medium"
                      } 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >{children}</a>
                  );
                },
                h1: ({ node, children, ...props }) => {
                  const text = String(children || '');
                  const isReferences = /references|sources|citations|bibliography/i.test(text);
                  return isReferences 
                    ? <h1 {...props} className="text-xs font-medium mt-4 mb-1 text-muted-foreground/70 uppercase tracking-wide">{children}</h1>
                    : <h1 {...props} className="text-3xl font-bold mt-8 mb-4 text-foreground border-b pb-2">{children}</h1>;
                },
                h2: ({ node, children, ...props }) => {
                  const text = String(children || '');
                  const isReferences = /references|sources|citations|bibliography/i.test(text);
                  return isReferences 
                    ? <h2 {...props} className="text-xs font-medium mt-4 mb-1 text-muted-foreground/70 uppercase tracking-wide">{children}</h2>
                    : <h2 {...props} className="text-2xl font-bold mt-6 mb-3 text-foreground">{children}</h2>;
                },
                h3: ({ node, ...props }) => (
                  <h3 {...props} className="text-xl font-semibold mt-4 mb-2 text-foreground" />
                ),
                h4: ({ node, ...props }) => (
                  <h4 {...props} className="text-lg font-semibold mt-3 mb-2 text-foreground" />
                ),
                p: ({ node, children, ...props }) => {
                  const text = String(children || '');
                  const isReferenceItem = /^\[\d+\]/.test(text.trim()) || /^https?:\/\//.test(text.trim());
                  return (
                    <p {...props} className={isReferenceItem 
                      ? "!mb-1 !text-[10px] !leading-tight !text-muted-foreground/50 break-all" 
                      : "mb-4 leading-relaxed text-foreground/90"
                    }>{children}</p>
                  );
                },
                ul: ({ node, ...props }) => (
                  <ul {...props} className="list-disc pl-6 mb-4 space-y-1 text-foreground/90" />
                ),
                ol: ({ node, children, ...props }) => {
                  const childText = String(children || '');
                  const looksLikeReferences = /https?:\/\/|www\.|\.com|\.org|\.net/i.test(childText);
                  return (
                    <ol {...props} className={looksLikeReferences 
                      ? "!list-decimal !pl-4 !mb-2 !space-y-0 !text-[10px] !text-muted-foreground/50" 
                      : "list-decimal pl-6 mb-4 space-y-1 text-foreground/90"
                    }>{children}</ol>
                  );
                },
                li: ({ node, children, ...props }) => {
                  const text = String(children || '');
                  const isReferenceItem = /https?:\/\/|www\.|\.com|\.org|\.net|\[\d+\]/i.test(text);
                  return (
                    <li {...props} className={isReferenceItem 
                      ? "!text-[10px] !leading-tight !text-muted-foreground/50 !font-normal !not-italic break-all !mb-0.5" 
                      : "leading-relaxed"
                    }>{children}</li>
                  );
                },
                blockquote: ({ node, ...props }) => (
                  <blockquote {...props} className="border-l-4 border-primary bg-muted/50 pl-4 py-2 my-4 italic" />
                ),
                code: ({ node, ...props }) => (
                  <code {...props} className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" />
                ),
                pre: ({ node, ...props }) => (
                  <pre {...props} className="bg-muted p-4 rounded-lg my-4 overflow-x-auto" />
                ),
                table: ({ node, ...props }) => (
                  <div className="overflow-x-auto my-6">
                    <table {...props} className="min-w-full divide-y divide-border" />
                  </div>
                ),
                thead: ({ node, ...props }) => (
                  <thead {...props} className="bg-muted" />
                ),
                tbody: ({ node, ...props }) => (
                  <tbody {...props} className="bg-card divide-y divide-border" />
                ),
                tr: ({ node, ...props }) => (
                  <tr {...props} className="hover:bg-muted/50 transition-colors" />
                ),
                th: ({ node, ...props }) => (
                  <th {...props} className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider" />
                ),
                td: ({ node, ...props }) => (
                  <td {...props} className="px-6 py-4 text-sm text-foreground/90" />
                ),
                hr: ({ node, ...props }) => (
                  <hr {...props} className="my-6 border-border" />
                ),
              }}
            >
              {paragraph}
            </ReactMarkdown>
          </div>
        );
        
        // Insert chart after every chartInterval paragraphs (but not immediately after heading)
        const shouldInsertChart = 
          (!hasHeading || pIndex > 0) && 
          (pIndex + 1) % chartInterval === 0 && 
          chartIndex < chartData.length;
        
        if (shouldInsertChart) {
          const chart = chartData[chartIndex];
          console.log('Rendering chart:', chart);
          
          // Validate chart has data
          if (!chart.data || chart.data.length === 0) {
            console.warn('Chart has no data:', chart.title);
            elements.push(
              <div key={`c-${sectionIndex}-${chartIndex}`} className="my-10 rounded-lg border-2 border-yellow-500 bg-card p-6">
                <h3 className="text-xl font-bold mb-4 text-yellow-600 dark:text-yellow-400">
                  {chart.title}
                </h3>
                <p className="text-muted-foreground">No data available for this chart</p>
              </div>
            );
          } else {
            elements.push(
              <div key={`c-${sectionIndex}-${chartIndex}`} className="my-10 rounded-lg border-2 border-red-500 bg-card p-6 shadow-lg">
                <h3 className="text-xl font-bold mb-6 text-red-600 dark:text-red-400">
                  {chart.title}
                </h3>
                {renderChart(chart)}
              </div>
            );
          }
          chartIndex++;
          localChartCount++;
        }
      });
      
      return <div key={`section-${sectionIndex}`}>{elements}</div>;
    });

    return (
      <>
        {contentElements}
        {citationsContent && (
          <Accordion type="single" collapsible className="mt-8 border rounded-lg">
            <AccordionItem value="citations" className="border-0">
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="text-sm font-medium">Sources & References</span>
                  {citationCount > 0 && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded-full">{citationCount}</span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="prose prose-slate dark:prose-invert max-w-none">
                  {renderMarkdown(citationsContent, true)}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}
      </>
    );
  };

  return (
    <DashboardLayout contentClassName="!p-0">
      <div className="bg-background p-4 md:p-8 min-h-screen">
        <DashboardPage
          title={report.title}
          breadcrumbs={[
            { label: "Premium", href: "/premium/deep-research" },
            { label: "Reports", href: "/premium/deep-research" },
            { label: report.title },
          ]}
        >
          <div className="space-y-4">
            {!isReadOnly && (
              <ReportPublicToggle
                reportId={report.id}
                isPublic={report.is_public || false}
                onToggle={() => queryClient.invalidateQueries({ queryKey: ["research-report", reportId] })}
              />
            )}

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
              {isAdmin && (
                <Button
                  onClick={() => setEditDialogOpen(true)}
                  variant="outline"
                  size="sm"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Report
                </Button>
              )}
              {!isReadOnly && report.status === "completed" && (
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
                  Research in progress... This typically takes up to 60 minutes.
                  {report.progress_stage && ` Current stage: ${report.progress_stage}`}
                </span>
                {!isReadOnly && (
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
                )}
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
        </div>
        </DashboardPage>
      </div>
      
      <DeepResearchEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        reportId={report.id}
        currentTitle={report.title}
        currentMarkdown={reportMarkdown}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["research-report", reportId] });
          setEditDialogOpen(false);
        }}
      />
    </DashboardLayout>
  );
}
