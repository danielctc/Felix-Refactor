import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { AlertCircle, CheckCircle, RefreshCw, Wrench, AlertTriangle } from "lucide-react";
import { checkReportHealth, type ReportHealthCheck } from "@/lib/contamination-detection";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface ReportMismatch {
  report_id: string;
  report_slug: string;
  current_report_type: string;
  wizard_type: string;
  wizard_id: string;
}

export default function AdminReportHealth() {
  useRequireAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState("overview");

  // Fetch reports with type mismatches
  const { data: mismatches, isLoading: loadingMismatches } = useQuery({
    queryKey: ["report-type-mismatches"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("detect_report_type_mismatches" as any);
      if (error) throw error;
      return data as ReportMismatch[];
    },
  });

  // Fetch reports marked for regeneration
  const needsRegenerationQuery = useQuery({
    queryKey: ["reports-needs-regeneration"],
    queryFn: async (): Promise<any[]> => {
      const result: any = await (supabase as any)
        .from("report")
        .select("id, slug, report_type, updated_at")
        .eq("needs_regeneration", true)
        .order("updated_at", { ascending: false });
      if (result.error) throw result.error;
      return result.data || [];
    },
  });
  const needsRegeneration = needsRegenerationQuery.data;

  // Fetch reports with contamination
  const { data: contaminated } = useQuery({
    queryKey: ["reports-contaminated"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report")
        .select("*")
        .not("contamination_detected" as any, "is", null)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch all reports for health check
  const { data: allReports, isLoading: loadingReports } = useQuery({
    queryKey: ["all-reports-health"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report")
        .select("slug, report_type, content, title")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });

  // Calculate health checks
  const healthChecks: ReportHealthCheck[] = allReports?.map(report => 
    checkReportHealth({
      slug: report.slug,
      report_type: report.report_type,
      content: report.content as Record<string, unknown> | null,
      subject: report.title || report.slug,
    })
  ) || [];

  const criticalReports = healthChecks.filter(h => h.overallHealth === 'critical');
  const warningReports = healthChecks.filter(h => h.overallHealth === 'warning');
  const healthyReports = healthChecks.filter(h => h.overallHealth === 'healthy');

  // Fix single mismatch
  const fixMismatch = useMutation({
    mutationFn: async (reportId: string) => {
      const { data, error } = await supabase.rpc("fix_report_type_mismatch" as any, {
        p_report_id: reportId,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast({
        title: "Report Type Fixed",
        description: "The report type has been corrected and marked for regeneration.",
      });
      queryClient.invalidateQueries({ queryKey: ["report-type-mismatches"] });
      queryClient.invalidateQueries({ queryKey: ["reports-needs-regeneration"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fix report type",
        variant: "destructive",
      });
    },
  });

  // Bulk fix all mismatches
  const bulkFixMismatches = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("bulk_fix_report_type_mismatches" as any);
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      const count = data?.[0]?.fixed_count || 0;
      toast({
        title: "Bulk Fix Complete",
        description: `Fixed ${count} report type mismatches. Reports marked for regeneration.`,
      });
      queryClient.invalidateQueries({ queryKey: ["report-type-mismatches"] });
      queryClient.invalidateQueries({ queryKey: ["reports-needs-regeneration"] });
      queryClient.invalidateQueries({ queryKey: ["all-reports-health"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to bulk fix mismatches",
        variant: "destructive",
      });
    },
  });

  // Clear needs_regeneration flag
  const clearRegenerationFlag = useMutation({
    mutationFn: async (reportId: string) => {
      const { error } = await supabase
        .from("report")
        .update({ needs_regeneration: false } as any)
        .eq("id", reportId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Flag cleared" });
      queryClient.invalidateQueries({ queryKey: ["reports-needs-regeneration"] });
    },
  });

  const getHealthBadge = (health: 'healthy' | 'warning' | 'critical') => {
    switch (health) {
      case 'critical':
        return <Badge variant="destructive" className="gap-1"><AlertCircle className="h-3 w-3" /> Critical</Badge>;
      case 'warning':
        return <Badge variant="outline" className="gap-1 text-yellow-600"><AlertTriangle className="h-3 w-3" /> Warning</Badge>;
      case 'healthy':
        return <Badge variant="secondary" className="gap-1"><CheckCircle className="h-3 w-3" /> Healthy</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Health Monitor"
        description="Monitor and fix report quality issues including type mismatches and content contamination"
      >
        <div className="space-y-6">
          {/* Overview Stats */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Critical Issues</CardTitle>
                <AlertCircle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{criticalReports.length}</div>
                <p className="text-xs text-muted-foreground">Require immediate attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Warnings</CardTitle>
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{warningReports.length}</div>
                <p className="text-xs text-muted-foreground">Should be reviewed</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Type Mismatches</CardTitle>
                <Wrench className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{mismatches?.length || 0}</div>
                <p className="text-xs text-muted-foreground">Reports with wrong type</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Healthy Reports</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{healthyReports.length}</div>
                <p className="text-xs text-muted-foreground">No issues detected</p>
              </CardContent>
            </Card>
          </div>

          {/* Bulk Actions */}
          {mismatches && mismatches.length > 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Type Mismatches Detected</AlertTitle>
              <AlertDescription className="flex items-center justify-between">
                <span>
                  {mismatches.length} report{mismatches.length !== 1 ? 's' : ''} have report_type that doesn't match their wizard's wizard_type.
                </span>
                <Button
                  onClick={() => bulkFixMismatches.mutate()}
                  disabled={bulkFixMismatches.isPending}
                  size="sm"
                >
                  <Wrench className="mr-2 h-4 w-4" />
                  Fix All Mismatches
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <Tabs value={selectedTab} onValueChange={setSelectedTab}>
            <TabsList>
              <TabsTrigger value="overview">Health Overview</TabsTrigger>
              <TabsTrigger value="mismatches">Type Mismatches ({mismatches?.length || 0})</TabsTrigger>
              <TabsTrigger value="contamination">Contamination ({contaminated?.length || 0})</TabsTrigger>
              <TabsTrigger value="regeneration">Needs Regeneration ({needsRegeneration?.length || 0})</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Report Health Status</CardTitle>
                  <CardDescription>
                    Showing health status for the most recent 100 reports
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {loadingReports ? (
                      <p>Loading...</p>
                    ) : (
                      healthChecks.slice(0, 20).map((check) => (
                        <div key={check.reportSlug} className="flex items-start justify-between border-b pb-4 last:border-0">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <code className="text-sm">{check.reportSlug}</code>
                              {getHealthBadge(check.overallHealth)}
                            </div>
                            {check.issues.length > 0 && (
                              <ul className="text-sm text-muted-foreground space-y-1">
                                {check.issues.map((issue, idx) => (
                                  <li key={idx}>• {issue}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="mismatches" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Report Type Mismatches</CardTitle>
                  <CardDescription>
                    Reports where report_type doesn't match wizard wizard_type
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingMismatches ? (
                    <p>Loading...</p>
                  ) : mismatches && mismatches.length > 0 ? (
                    <div className="space-y-4">
                      {mismatches.map((mismatch) => (
                        <div key={mismatch.report_id} className="flex items-start justify-between border-b pb-4 last:border-0">
                          <div className="space-y-1">
                            <code className="text-sm">{mismatch.report_slug}</code>
                            <div className="text-sm text-muted-foreground">
                              Current: <span className="text-destructive">{mismatch.current_report_type}</span> →
                              Should be: <span className="text-green-600">{mismatch.wizard_type}</span>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => fixMismatch.mutate(mismatch.report_id)}
                            disabled={fixMismatch.isPending}
                          >
                            <Wrench className="mr-2 h-4 w-4" />
                            Fix
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No type mismatches found</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contamination" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Content Contamination</CardTitle>
                  <CardDescription>
                    Reports with detected contamination from other products
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {contaminated && contaminated.length > 0 ? (
                    <div className="space-y-4">
                      {contaminated.map((report) => (
                        <div key={report.id} className="border-b pb-4 last:border-0">
                          <code className="text-sm">{report.slug}</code>
                      <div className="text-sm text-muted-foreground mt-1">
                        Contaminants: {(report as any).contamination_detected?.join(', ')}
                      </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No contamination detected</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="regeneration" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Reports Needing Regeneration</CardTitle>
                  <CardDescription>
                    Reports marked for regeneration after fixes
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {needsRegeneration && needsRegeneration.length > 0 ? (
                    <div className="space-y-4">
                      {needsRegeneration.map((report) => (
                        <div key={report.id} className="flex items-center justify-between border-b pb-4 last:border-0">
                          <div>
                            <code className="text-sm">{report.slug}</code>
                            <div className="text-sm text-muted-foreground">
                              Type: {report.report_type}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => clearRegenerationFlag.mutate(report.id)}
                          >
                            Clear Flag
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No reports need regeneration</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
