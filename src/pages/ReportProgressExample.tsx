import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useReportNotifications } from "@/hooks/useReportNotifications";
import { Rocket } from "lucide-react";

export default function ReportProgressExample() {
  const [reportSlug, setReportSlug] = useState<string | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string | null>(null);
  
  const { ProgressModal } = useReportNotifications({
    reportSlug: reportSlug || undefined,
    processingStatus,
    reportTitle: "AWS Cloud Migration Strategy",
  });

  const handleStartReport = () => {
    const slug = `test-report-${Date.now()}`;
    setReportSlug(slug);
    setProcessingStatus("processing");
    
    // Simulate report completion after 10 seconds
    setTimeout(() => {
      setProcessingStatus("completed");
    }, 10000);
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Report Progress Tracking Demo</h1>
          <p className="text-muted-foreground mt-2">
            Test the real-time progress tracking UI with simulated report generation
          </p>
        </div>

        <Card className="p-8">
          <div className="text-center space-y-6">
            <Rocket className="h-16 w-16 mx-auto text-primary" />
            <div>
              <h2 className="text-2xl font-semibold mb-2">
                Generate a Test Report
              </h2>
              <p className="text-muted-foreground">
                Click the button below to see the progress tracking modal in action
              </p>
            </div>
            
            <Button 
              size="lg" 
              onClick={handleStartReport}
              disabled={processingStatus === "processing"}
              className="gap-2"
            >
              <Rocket className="h-5 w-5" />
              {processingStatus === "processing" ? "Generating..." : "Start Report Generation"}
            </Button>

            {processingStatus === "completed" && (
              <div className="mt-4 p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="text-green-700 dark:text-green-300 font-medium">
                  ✅ Report completed successfully!
                </p>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-lg mb-4">Features Demonstrated:</h3>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Real-time progress updates</strong> - Progress bar updates as the report generates</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Stage indicators</strong> - Shows which phase the report is in (research, generation, validation)</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Tool call tracking</strong> - Displays how many external APIs were called (Perplexity, Tavily, Firecrawl)</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Time estimates</strong> - Shows estimated time remaining</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Section & chart tracking</strong> - Monitors progress on sections and charts generated</span>
            </li>
            <li className="flex gap-2">
              <span className="text-primary">•</span>
              <span><strong>Supabase Realtime</strong> - Uses WebSocket connections for instant updates</span>
            </li>
          </ul>
        </Card>

        <Card className="p-6 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <h3 className="font-semibold text-lg mb-2 text-blue-900 dark:text-blue-100">
            💡 How It Works
          </h3>
          <p className="text-sm text-blue-800 dark:text-blue-200">
            When a report is generated, the build edge function streams progress updates to the 
            <code className="mx-1 px-1 py-0.5 bg-blue-100 dark:bg-blue-900 rounded">report_progress</code> table. 
            The frontend subscribes to these changes using Supabase Realtime, providing instant feedback 
            to users about tool calls, AI generation stages, and estimated completion times.
          </p>
        </Card>
      </div>

      {/* Progress Modal renders automatically when report is processing */}
      {ProgressModal}
    </DashboardLayout>
  );
}
