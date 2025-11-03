import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, FileText } from "lucide-react";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useReportTypes } from "@/features/report-types";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

interface BuilderTabProps {
  onReportGenerated?: (report: any) => void;
}

export function BuilderTab({ onReportGenerated }: BuilderTabProps) {
  const { buildReport, isBuilding, reportData } = useReportBuilder();
  const { data: reportTypes, isLoading: isLoadingTypes } = useReportTypes();
  
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [reportType, setReportType] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [previousReports, setPreviousReports] = useState<any[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  useEffect(() => {
    loadPreviousReports();
  }, []);

  const loadPreviousReports = async () => {
    setLoadingReports(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('report')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setPreviousReports(data || []);
    } catch (error) {
      console.error('Error loading previous reports:', error);
    } finally {
      setLoadingReports(false);
    }
  };

  const handleLoadReport = (report: any) => {
    if (onReportGenerated) {
      onReportGenerated(report);
    }
  };

  const handleBuild = async () => {
    if (!title.trim() || !subject.trim()) return;

    try {
      const report = await buildReport({
        title,
        subject,
        reportType: reportType || undefined,
        systemPrompt: systemPrompt || undefined,
      });
      
      if (report && onReportGenerated) {
        onReportGenerated(report);
      }
    } catch (error) {
      // Error already handled in hook
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Previous Reports Sidebar */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Previous Reports
          </CardTitle>
          <CardDescription>
            Load a previously generated report
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingReports ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : previousReports.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No previous reports found
            </div>
          ) : (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-2">
                {previousReports.map((report) => (
                  <Button
                    key={report.id}
                    variant="ghost"
                    className="w-full justify-start h-auto py-3 px-3"
                    onClick={() => handleLoadReport(report)}
                  >
                    <div className="flex flex-col items-start gap-1 text-left">
                      <div className="font-medium text-sm">{report.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Build Form and Response */}
      <div className="lg:col-span-2 grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Report Configuration</CardTitle>
          <CardDescription>
            Define inputs that drive the C1 API and report generation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Report Title *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Q4 2024 Cloud Infrastructure Report"
              disabled={isBuilding}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subject">Subject / Prompt *</Label>
            <Textarea
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Generate a comprehensive cloud infrastructure analysis..."
              rows={4}
              disabled={isBuilding}
            />
            <p className="text-xs text-muted-foreground">
              This drives the C1 API to generate your report content
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reportType">Report Type</Label>
            <Select
              value={reportType || undefined}
              onValueChange={(value) => setReportType(value || "")}
              disabled={isBuilding || isLoadingTypes}
            >
              <SelectTrigger id="reportType">
                <SelectValue placeholder="Select a report type (optional)" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                {reportTypes?.map((type) => (
                  <SelectItem key={type.id} value={type.name}>
                    {type.name} - {type.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Choose a specific report type or leave blank for universal
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="systemPrompt">System Prompt Override</Label>
            <Textarea
              id="systemPrompt"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="You are a cloud architecture expert..."
              rows={3}
              disabled={isBuilding}
            />
          </div>

          <Button
            onClick={handleBuild}
            disabled={isBuilding || !title.trim() || !subject.trim()}
            className="w-full"
          >
            {isBuilding ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Report...
              </>
            ) : (
              "Generate Report"
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>API Response</CardTitle>
          <CardDescription>
            C1 API response will appear here
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isBuilding ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : reportData ? (
            <div className="space-y-4">
              <div className="text-sm font-medium">Report ID: {reportData.slug}</div>
              <pre className="bg-muted p-4 rounded-lg text-xs overflow-auto max-h-96">
                {JSON.stringify(reportData.content, null, 2)}
              </pre>
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              Fill in the form and generate a report to see the API response
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
