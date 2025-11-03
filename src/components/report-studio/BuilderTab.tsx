import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useReportTypes } from "@/features/report-types";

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
    <div className="grid gap-6 lg:grid-cols-2">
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
  );
}
