import { useCallback, useMemo, useSyncExternalStore, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown, Loader2, RefreshCw, ChevronLeft, ChevronDown, Edit } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { useToast, toast } from "@/hooks/use-toast";
import C1Component, { type C1ReportData } from "@/components/C1Component";
import { ThesysRenderer } from "@/components/report-studio/ThesysRenderer";
import { ComparisonReportRenderer } from "@/components/report-studio/ComparisonReportRenderer";
import { ReportThemeProvider } from "@/components/report-studio/ReportThemeProvider";
import { ReportProgressIndicator } from "@/components/ReportProgressIndicator";
import { WizardComponentRenderer } from "@/features/custom-wizards";
import { C1_THEMES } from "@/features/dashboards/c1/themes";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchDashboardBySlug,
} from "@/lib/reports";
import { useReportCosts } from "@/features/admin/report-costs/hooks";
import { useReportNotifications } from "@/hooks/useReportNotifications";
import { AdSlot } from "@/features/advertisements";
import { ReportEditDialog } from "@/features/reports/ReportEditDialog";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

const DASHBOARD_QUERY_KEY = "dashboard";

export default function Dashboard() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { isAdmin, isSuperadmin } = useRequireAdmin({ redirectTo: null });

  const [toneValue, setToneValue] = useState<number>(50);
  const [showToneDialog, setShowToneDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isRequestingCredits, setIsRequestingCredits] = useState(false);

  const {
    data: dashboard,
    isPending,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: [DASHBOARD_QUERY_KEY, slug],
    queryFn: async () => {
      if (!slug) throw new Error("Missing dashboard slug");
      const result = await fetchDashboardBySlug(slug);
      
      // If dashboard doesn't exist, the report might still be processing
      // fetchDashboardBySlug will return null, which is fine - we'll show appropriate message
      return result;
    },
    enabled: Boolean(slug),
    refetchOnWindowFocus: false,
    retry: 2,
    refetchInterval: (query) => {
      const data = query.state.data;
      // Stop refetching if:
      // 1. Status is 'completed', 'failed', OR
      // 2. No processing status (null/undefined), OR  
      // 3. Progress shows complete stage
      if (!data?.processing_status || 
          data.processing_status === 'completed' || 
          data.processing_status === 'failed') {
        console.log('[Dashboard] Stopping refetch - status:', data?.processing_status);
        return false;
      }
      console.log('[Dashboard] Continuing refetch - status:', data.processing_status);
      return 10000; // 10 seconds
    },
  });

  const { data: reportCosts } = useReportCosts();

  // Extract proper report title from c1_response
  const reportTitle = useMemo(() => {
    if (dashboard?.c1_response && 
        typeof dashboard.c1_response === 'object' && 
        'title' in dashboard.c1_response) {
      return String(dashboard.c1_response.title);
    }
    return slug || 'Your report';
  }, [dashboard?.c1_response, slug]);

  // Enable browser notifications for report completion
  useReportNotifications({
    reportSlug: slug,
    processingStatus: dashboard?.processing_status,
    reportTitle,
  });

  const rebuildMutation = useMutation({
    mutationFn: async (tone: number = 50) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");
      if (!slug) throw new Error("Missing dashboard slug");
      
      // Clean up any stalled progress records and reset status
      await supabase.from("report_progress").delete().eq("slug", slug);
      await supabase
        .from("dashboard")
        .update({ processing_status: "processing", processing_error: null })
        .eq("slug", slug);
      
      const { data, error } = await supabase.functions.invoke("build", {
        body: {
          slug,
          subject: `Weblib Technology Evaluation`,
          tone,
          rebuild: true,
          report_type: "technology",
          detail_level: tone < 33 ? "brief" : tone > 66 ? "comprehensive" : "balanced",
          included_sections: [
            "hero",
            "kpis",
            "learn",
            "adoption_and_demand",
            "risk_and_remedy",
            "deployments",
            "value_levers",
            "costs",
            "skills",
            "sentiment",
            "tools_and_alternatives",
            "partners",
            "demo_availability",
            "pilot_or_eval_plan",
            "actions_next_30d"
          ],
        },
      });

      if (error) {
        // Reset status on immediate error
        await supabase
          .from("dashboard")
          .update({ processing_status: "failed", processing_error: error.message })
          .eq("slug", slug);
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      toast({
        title: "🚀 Report regeneration started!",
        description: "Comprehensive reports with 15 sections take 5-10 minutes. Progress updates will appear below.",
        duration: 8000, // Show for 8 seconds
      });
      
      if (slug) {
        queryClient.invalidateQueries({ queryKey: [DASHBOARD_QUERY_KEY, slug] });
      }
      setShowToneDialog(false);
    },
    onError: (error) => {
      console.error("Rebuild error:", error);
      toast({
        title: "❌ Refresh failed",
        description: error instanceof Error ? error.message : "Failed to start report generation. Please try again.",
        variant: "destructive",
        duration: 10000, // Show error longer
      });
    },
  });

  const parsedResponse = useMemo(() => {
    if (!dashboard || typeof dashboard.c1_response !== "object") {
      return null;
    }

    return dashboard.c1_response as C1ReportData;
  }, [dashboard]);

  // Detect if data is in Thesys format (has component tree structure)
  // Supports:
  // 1. Single object { component: ... }
  // 2. Arrays [{ component: ... }, ...]
  // 3. Root structure { _type: "root", children: [...] } with children having _type keys
  const isThesysFormat = useMemo(() => {
    if (!dashboard?.c1_response) return false;
    
    // Single component object: { component: "Card", props: {...} }
    if (typeof dashboard.c1_response === "object" && 
        !Array.isArray(dashboard.c1_response) &&
        "component" in dashboard.c1_response) {
      return true;
    }
    
    // Root structure: { _type: "root", children: [...] }
    // This is the format used by comparison reports with Header, Section, etc.
    if (typeof dashboard.c1_response === "object" && 
        !Array.isArray(dashboard.c1_response) &&
        "_type" in dashboard.c1_response &&
        "children" in dashboard.c1_response &&
        Array.isArray((dashboard.c1_response as any).children)) {
      return true;
    }
    
    // Thesys tree format: { thesys: { tree: { root: { type: "Report", children: [...] } } } }
    if (typeof dashboard.c1_response === "object" && 
        !Array.isArray(dashboard.c1_response) &&
        "thesys" in dashboard.c1_response &&
        typeof (dashboard.c1_response as any).thesys?.tree?.root === "object") {
      return true;
    }
    
    // Array of components: [{ component: "Card", props: {...} }, ...]
    if (Array.isArray(dashboard.c1_response) && 
        dashboard.c1_response.length > 0 &&
        typeof dashboard.c1_response[0] === "object" &&
        dashboard.c1_response[0] !== null &&
        "component" in dashboard.c1_response[0]) {
      return true;
    }
    
    return false;
  }, [dashboard?.c1_response]);

  // Detect if data is in Comparison report format (has sections array and reportTitle)
  const isComparisonFormat = useMemo(() => {
    if (!dashboard?.c1_response) return false;
    if (Array.isArray(dashboard.c1_response)) return false; // Arrays are Thesys format
    if (typeof dashboard.c1_response !== "object") return false;
    
    const response = dashboard.c1_response as Record<string, unknown>;
    
    // Skip if it's a root structure with _type (handled by ThesysRenderer)
    if ("_type" in response && "children" in response) {
      return false;
    }
    
    return ("sections" in response || "reportTitle" in response) &&
           !("component" in response) &&
           (Array.isArray(response.sections) || typeof response.reportTitle === "string");
  }, [dashboard?.c1_response]);

  // Transform thesys.tree.root format to ThesysRenderer format
  const thesysData = useMemo(() => {
    if (!dashboard?.c1_response || !isThesysFormat) return null;
    
    const response = dashboard.c1_response as Record<string, unknown>;
    
    // If already has component key, return as-is
    if ("component" in response) {
      return response;
    }
    
    // If has _type and children (root structure), transform to component format
    if ("_type" in response && "children" in response) {
      return response;
    }
    
    // If has thesys.tree.root, transform to component format
    if ("thesys" in response) {
      const thesys = response.thesys as any;
      const root = thesys?.tree?.root;
      if (root && typeof root === "object") {
        // Transform { type: "Report", props: {...}, children: [...] } 
        // to { component: "Report", props: { ..., children: [...] } } format
        const transformNode = (node: any): any => {
          if (!node || typeof node !== "object") return node;
          
          if (node.type) {
            const transformed: any = {
              component: node.type,
              props: { ...node.props }
            };
            
            if (Array.isArray(node.children) && node.children.length > 0) {
              transformed.props.children = node.children.map(transformNode);
            }
            
            return transformed;
          }
          return node;
        };
        
        const transformedComponent = transformNode(root);
        
        // ThesysRenderer expects { component: ThesysComponent } at root level
        // The transformedComponent IS the ThesysComponent already
        return {
          component: transformedComponent,
          demo_availability: response.demo_availability,
          partners: response.partners,
          sentiment: response.sentiment,
          risk_and_remedy: response.risk_and_remedy,
          innovation_analysis: response.innovation_analysis,
        };
      }
    }
    
    return response;
  }, [dashboard?.c1_response, isThesysFormat]);

  const lastUpdated = useMemo(() => {
    if (!dashboard?.updated_at) return null;
    try {
      const parsed = new Date(dashboard.updated_at);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    } catch (err) {
      console.error("Failed to parse dashboard updated_at", err);
      return null;
    }
  }, [dashboard?.updated_at]);

  const rebuildError = rebuildMutation.error as { message?: string } | null;

  // Fetch real topic monitors
  const { data: topicMonitors = [] } = useQuery({
    queryKey: ["topic-monitors"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topic_monitors")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch real monitor updates (recent events)
  const { data: topicEvents = [] } = useQuery({
    queryKey: ["monitor-updates-recent"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("monitor_updates")
        .select(`
          id,
          title,
          source_url,
          summary,
          published_at,
          monitor_id,
          topic_monitors (
            name
          )
        `)
        .order("published_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      
      return (data || []).map(update => ({
        id: update.id,
        title: update.title,
        url: update.source_url || "#",
        snippet: update.summary,
        event_date: update.published_at ? new Date(update.published_at).toISOString().split('T')[0] : null,
        topic_name: update.topic_monitors?.name || "Unknown",
      }));
    },
    refetchInterval: 30000,
  });

  const handleExport = useCallback(async () => {
    if (!slug || !dashboard || isExporting) return;
    
    setIsExporting(true);
    
    try {
      // Dynamic import to avoid loading libraries until needed
      const { exportScreenshotPdf } = await import('@/lib/pdf-screenshot-export');
      
      // Get user info for PDF
      const { data: { user } } = await supabase.auth.getUser();
      const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
      const userEmail = user?.email || '';
      
      const title = 
        dashboard.c1_response && 
        typeof dashboard.c1_response === 'object' && 
        'title' in dashboard.c1_response 
          ? String(dashboard.c1_response.title) 
          : slug;
      
      const filename = `${slug}_${new Date().toISOString().split('T')[0]}.pdf`;
      
      toast({
        title: "Generating PDF...",
        description: "Capturing report content. This may take a moment.",
      });

      await exportScreenshotPdf({
        filename,
        reportTitle: title,
        userName,
        userEmail,
        contentSelector: '[data-report-content="true"], .report-content, main > div:last-child',
      });

      toast({
        title: "PDF downloaded",
        description: `${filename} has been saved to your downloads.`,
      });
    } catch (error) {
      console.error("Export failed:", error);
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Failed to generate PDF",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  }, [slug, dashboard, isExporting, toast]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <AdSlot placement="banner-top" className="flex justify-center" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              title="Go back"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Dashboard</h1>
              {slug ? (
                <p className="text-muted-foreground mt-2">
                  Showing the latest build for <span className="font-medium text-foreground">{slug}</span>
                  {lastUpdated && (
                    <span className="block text-sm text-muted-foreground">
                      Updated {lastUpdated.toLocaleString()}
                    </span>
                  )}
                </p>
              ) : (
                <p className="text-muted-foreground mt-2">
                  Provide a report slug in the URL to load a dashboard canvas.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditDialog(true)}
              disabled={!dashboard}
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Dialog open={showToneDialog} onOpenChange={setShowToneDialog}>
              <DialogTrigger asChild>
                {(isAdmin || isSuperadmin) ? (
                  <Button
                    variant="secondary"
                    disabled={!slug || rebuildMutation.isPending}
                  >
                    {rebuildMutation.isPending ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="mr-2 h-4 w-4" />
                    )}
                    Refresh report
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    disabled
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh report (Coming Soon)
                  </Button>
                )}
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Adjust Report Tone</DialogTitle>
                  <DialogDescription>
                    Slide to set the complexity level for the regenerated report
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  <div className="space-y-3">
                    <Slider
                      min={0}
                      max={100}
                      step={1}
                      value={[toneValue]}
                      onValueChange={(vals) => setToneValue(vals[0])}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Simple & Accessible</span>
                      <span className="font-medium text-foreground">
                        {toneValue < 33 ? "Simple" : toneValue > 66 ? "Technical" : "Balanced"}
                      </span>
                      <span>Technical & Detailed</span>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowToneDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => rebuildMutation.mutate(toneValue)} disabled={rebuildMutation.isPending}>
                      {rebuildMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        "Regenerate Report"
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            <Button
              onClick={handleExport}
              disabled={!slug || isExporting}
              style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))', color: 'white' }}
              className="hover:opacity-90 transition-opacity"
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              Export PDF
            </Button>
          </div>
        </div>

        {!slug && (
          <Alert>
            <AlertTitle>Missing slug</AlertTitle>
            <AlertDescription>
              Use a dashboard URL such as <code>/d/example</code> to load report data.
            </AlertDescription>
          </Alert>
        )}

        {isPending ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading report data
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Fetching the latest canvas build…</p>
            </CardContent>
          </Card>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load report</AlertTitle>
            <AlertDescription>
              {error instanceof Error && error.message
                ? error.message
                : "We couldn't fetch the dashboard data. Please try again."}
            </AlertDescription>
          </Alert>
        ) : dashboard ? (
          <>
            {dashboard.processing_status === 'failed' && dashboard.processing_error && (
              <Alert variant="destructive">
                <AlertTitle>Report generation failed</AlertTitle>
                <AlertDescription>
                  {dashboard.processing_error.includes('[CREDITS_EXHAUSTED]') ? (
                    <div className="space-y-3">
                      <p>You've used all your available credits to generate reports.</p>
                      <p className="text-sm opacity-80">
                        To request more credits, click below to notify the Compare the Cloud team.
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={async () => {
                          setIsRequestingCredits(true);
                          try {
                            const { data: { user } } = await supabase.auth.getUser();
                            await supabase.functions.invoke('send-admin-alert', {
                              body: {
                                alertType: 'quota_exhausted',
                                userEmail: user?.email || '',
                                userName: user?.user_metadata?.full_name || user?.email?.split('@')[0],
                                userId: user?.id,
                                tokensRemaining: 0,
                                reportTitle: slug,
                              }
                            });
                            toast({
                              title: "Request sent!",
                              description: "The Compare the Cloud team has been notified. We'll review your account shortly.",
                            });
                          } catch (error) {
                            toast({
                              title: "Failed to send request",
                              description: "Please try again or contact support directly.",
                              variant: "destructive",
                            });
                          } finally {
                            setIsRequestingCredits(false);
                          }
                        }}
                        disabled={isRequestingCredits}
                      >
                        {isRequestingCredits ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending request...
                          </>
                        ) : (
                          'Request More Credits'
                        )}
                      </Button>
                    </div>
                  ) : (
                    <>
                      {dashboard.processing_error}
                      <div className="mt-2">
                        <Button variant="outline" size="sm" onClick={() => rebuildMutation.mutate(undefined)}>
                          Try Again
                        </Button>
                      </div>
                    </>
                  )}
                </AlertDescription>
              </Alert>
            )}
            
            {dashboard.is_stale && (
              <Alert className="border-amber-500/50 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-100">
                <AlertTitle>Stale data</AlertTitle>
                <AlertDescription>
                  The cached report is flagged as stale. Use the refresh control to rebuild it.
                </AlertDescription>
              </Alert>
            )}

            {rebuildMutation.isError && (
              <Alert variant="destructive">
                <AlertTitle>Refresh failed</AlertTitle>
                <AlertDescription>
                  {rebuildError?.message || "We couldn't rebuild the report. Please try again."}
                </AlertDescription>
              </Alert>
            )}

            {dashboard.processing_status === 'processing' ? (
              <ReportProgressIndicator 
                startTime={dashboard.created_at || undefined}
                reportType={dashboard.slug?.includes('comparison') ? 'comparison' : dashboard.slug?.includes('practice') ? 'practice' : ''}
              />
            ) : isComparisonFormat ? (
              <ReportThemeProvider theme={C1_THEMES.default}>
                <ComparisonReportRenderer data={dashboard.c1_response as any} />
              </ReportThemeProvider>
            ) : isThesysFormat && thesysData ? (
              <ReportThemeProvider theme={C1_THEMES.thesys}>
                <ThesysRenderer data={thesysData as any} />
              </ReportThemeProvider>
            ) : (
              <>
                <C1Component data={parsedResponse} featuredType={(dashboard as any).featured_type} />
                {/* Render wizard components if present */}
                {typeof dashboard.c1_response === 'object' && 
                 dashboard.c1_response !== null && 
                 !Array.isArray(dashboard.c1_response) &&
                 'meta' in dashboard.c1_response &&
                 dashboard.c1_response.meta &&
                 typeof dashboard.c1_response.meta === 'object' &&
                 'components' in dashboard.c1_response.meta &&
                 'form_data' in dashboard.c1_response.meta && (
                  <div className="mt-6">
                    <WizardComponentRenderer 
                      components={(dashboard.c1_response.meta as any).components}
                      formData={(dashboard.c1_response.meta as any).form_data}
                    />
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          <Alert>
            <AlertTitle>No report found</AlertTitle>
            <AlertDescription>
              We couldn't find a dashboard build for this slug. Try refreshing or building a new report.
            </AlertDescription>
          </Alert>
        )}

        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Topic monitors</h2>
            <button className="rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white">Add topic</button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Name</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Query</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Frequency</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {topicMonitors.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      No topic monitors yet. Premium users can add topics to monitor.
                    </td>
                  </tr>
                ) : (
                  topicMonitors.map((monitor) => (
                    <tr key={monitor.id}>
                      <td className="px-4 py-2 font-medium text-slate-900">{monitor.name}</td>
                      <td className="px-4 py-2 text-slate-700">
                        {monitor.description || "Monitoring updates"}
                      </td>
                      <td className="px-4 py-2 capitalize">
                        {monitor.check_frequency_hours ? 
                          monitor.check_frequency_hours === 24 ? "Daily" : 
                          monitor.check_frequency_hours === 168 ? "Weekly" : 
                          `Every ${monitor.check_frequency_hours}h` 
                          : "Daily"}
                      </td>
                      <td className="px-4 py-2">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          monitor.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {monitor.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ul className="mt-4 space-y-3">
            {topicEvents.length === 0 ? (
              <li className="rounded border border-slate-200 bg-white p-6 text-center text-slate-500">
                No recent updates. Check back soon!
              </li>
            ) : (
              topicEvents.map((event) => (
                <li key={event.id} className="rounded border border-slate-200 bg-white p-3">
                  <p className="text-xs text-slate-500">
                    {event.event_date ? new Date(event.event_date).toLocaleDateString('en-GB') : 'Date unknown'}
                  </p>
                  <a 
                    href={event.url} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-sm font-semibold text-slate-900 hover:text-primary"
                  >
                    {event.title}
                  </a>
                  <p className="mt-1 text-sm text-slate-700">{event.snippet}</p>
                  <p className="mt-1 text-xs text-slate-500">{event.topic_name}</p>
                </li>
              ))
            )}
          </ul>
        </section>

        {dashboard && (
          <ReportEditDialog
            open={showEditDialog}
            onOpenChange={setShowEditDialog}
            reportId={dashboard.slug}
            currentTitle={dashboard.slug}
            currentStatus="published"
            currentContent={dashboard.c1_response}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: [DASHBOARD_QUERY_KEY, slug] });
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
