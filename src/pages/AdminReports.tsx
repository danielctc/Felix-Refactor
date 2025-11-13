import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Search, Eye, Trash2, Lock, Globe, RefreshCw, FileText, Activity, History } from "lucide-react";
import { toast } from "sonner";
import { ReportVersionHistory } from "@/features/reports/ReportVersionHistory";

export default function AdminReports() {
  const { loading } = useRequireAdmin();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [selectedReportForVersions, setSelectedReportForVersions] = useState<{id: string, slug: string} | null>(null);

  const { data: reports, refetch: refetchReports } = useQuery({
    queryKey: ["admin-reports"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const { data: auditLogs } = useQuery({
    queryKey: ["report-audit-logs", selectedReport],
    queryFn: async () => {
      if (!selectedReport) return [];
      
      const { data, error } = await (supabase as any)
        .from("report_audit_log")
        .select("*")
        .eq("report_slug", selectedReport)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedReport,
  });

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to delete this report?")) return;

    const { error } = await supabase
      .from("report")
      .delete()
      .eq("id", reportId);

    if (error) {
      toast.error("Failed to delete report");
    } else {
      toast.success("Report deleted successfully");
      refetchReports();
    }
  };

  const filteredReports = reports?.filter(
    (report) =>
      report.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.slug.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="container mx-auto p-6">Loading...</div>;
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Reports Management</h1>
          <p className="text-muted-foreground">View and manage all reports with audit logs</p>
        </div>
        <Badge variant="secondary">{reports?.length || 0} Total Reports</Badge>
      </div>

      <Tabs defaultValue="reports" className="space-y-4">
        <TabsList>
          <TabsTrigger value="reports" className="gap-2">
            <FileText className="h-4 w-4" />
            All Reports
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-2" disabled={!selectedReport}>
            <Activity className="h-4 w-4" />
            Audit Log
            {selectedReport && <Badge variant="outline" className="ml-2">Selected</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reports by title or slug..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="grid gap-4">
            {filteredReports?.map((report) => (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <CardTitle className="flex items-center gap-2">
                        {report.title || report.slug}
                        {(report as any).is_public ? (
                          <Badge variant="secondary" className="gap-1">
                            <Globe className="h-3 w-3" />
                            Public
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1">
                            <Lock className="h-3 w-3" />
                            Private
                          </Badge>
                        )}
                        {(report as any).generation_count > 1 && (
                          <Badge variant="outline" className="gap-1">
                            <RefreshCw className="h-3 w-3" />
                            v{(report as any).generation_count}
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="space-y-1">
                        <div>Slug: {report.slug}</div>
                        <div>Type: {report.report_type || "Unknown"}</div>
                        <div>Created: {format(new Date(report.created_at), "PPpp")}</div>
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedReport(report.slug)}
                      >
                        <Activity className="h-4 w-4 mr-2" />
                        View Audit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/reports/${report.slug}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedReportForVersions({ id: report.id, slug: report.slug });
                          setVersionHistoryOpen(true);
                        }}
                        title="View version history"
                      >
                        <History className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteReport(report.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          {selectedReport && (
            <Card>
              <CardHeader>
                <CardTitle>Audit Log for: {selectedReport}</CardTitle>
                <CardDescription>
                  Complete history of all actions performed on this report
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {auditLogs?.map((log) => (
                    <div key={log.id} className="border-l-2 border-primary pl-4 py-2">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge>{log.action}</Badge>
                            <span className="text-sm text-muted-foreground">
                              by {log.user_email || "System"}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {format(new Date(log.created_at), "PPpp")}
                          </div>
                          {log.changes && Object.keys(log.changes).length > 0 && (
                            <pre className="text-xs bg-muted p-2 rounded mt-2">
                              {JSON.stringify(log.changes, null, 2)}
                            </pre>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!auditLogs || auditLogs.length === 0) && (
                    <div className="text-center text-muted-foreground py-8">
                      No audit logs found for this report
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {selectedReportForVersions && (
        <ReportVersionHistory
          open={versionHistoryOpen}
          onOpenChange={setVersionHistoryOpen}
          reportId={selectedReportForVersions.id}
          reportSlug={selectedReportForVersions.slug}
          onRestore={() => {
            refetchReports();
            toast.success("Report restored from version history");
          }}
        />
      )}
    </div>
  );
}
