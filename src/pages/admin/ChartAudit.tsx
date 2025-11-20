import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AuditResult {
  slug: string;
  title: string;
  reportType: string;
  hasPlaceholders: boolean;
  placeholders: string[];
  createdAt: string;
}

const ChartAudit = () => {
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);

  const { data: auditResults, isLoading, refetch } = useQuery({
    queryKey: ["chart-audit"],
    queryFn: async () => {
      const { data: reports, error } = await supabase
        .from("report")
        .select("slug, title, report_type, content, created_at")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      const results: AuditResult[] = reports.map((report) => {
        const contentStr = JSON.stringify(report.content);
        const placeholderRegex = /\{\{CHART_PLACEHOLDER:([^:]+):([^}]+)\}\}/g;
        const matches = Array.from(contentStr.matchAll(placeholderRegex));
        
        return {
          slug: report.slug,
          title: report.title || "Untitled",
          reportType: report.report_type || "unknown",
          hasPlaceholders: matches.length > 0,
          placeholders: matches.map(m => `${m[1]}: ${m[2]}`),
          createdAt: report.created_at,
        };
      });

      return results;
    },
    enabled: false,
  });

  const handleScan = async () => {
    setIsScanning(true);
    try {
      await refetch();
      toast({
        title: "Scan Complete",
        description: `Analysed ${auditResults?.length || 0} reports`,
      });
    } catch (error) {
      toast({
        title: "Scan Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };

  const reportsWithIssues = auditResults?.filter(r => r.hasPlaceholders) || [];
  const healthyReports = auditResults?.filter(r => !r.hasPlaceholders) || [];

  return (
    <DashboardLayout>
      <DashboardPage
        title="Chart Audit Tool"
        description="Scan reports for unresolved chart placeholders"
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Chart Audit" },
        ]}
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Audit Summary</CardTitle>
              <CardDescription>
                Scan your reports to find missing charts and chart generation issues
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Button
                  onClick={handleScan}
                  disabled={isScanning || isLoading}
                  size="lg"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Scan Reports
                    </>
                  )}
                </Button>

                {auditResults && (
                  <div className="flex gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-destructive">
                        {reportsWithIssues.length}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        With Issues
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {healthyReports.length}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Healthy
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {auditResults && reportsWithIssues.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  Reports with Missing Charts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {reportsWithIssues.map((report) => (
                    <div
                      key={report.slug}
                      className="border rounded-lg p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold">{report.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {report.slug}
                          </p>
                        </div>
                        <Badge variant="destructive">
                          {report.placeholders.length} missing
                        </Badge>
                      </div>
                      <div className="text-sm">
                        <p className="font-medium mb-1">Missing charts:</p>
                        <ul className="list-disc list-inside space-y-1">
                          {report.placeholders.map((p, i) => (
                            <li key={i} className="text-muted-foreground">
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.open(`/d/${report.slug}`, '_blank')}
                        >
                          View Report
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            toast({
                              title: "Regeneration Required",
                              description: "Navigate to the report and use the regenerate button",
                            });
                          }}
                        >
                          Fix Instructions
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {auditResults && reportsWithIssues.length === 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  All Reports Healthy
                </CardTitle>
                <CardDescription>
                  No chart placeholders found in the scanned reports
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default ChartAudit;
