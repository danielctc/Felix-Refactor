import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TestRunner } from "./testRunner";
import { TestRun, TestSummary } from "./types";
import { CheckCircle2, XCircle, Clock, PlayCircle, ExternalLink, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export function TestBotPanel() {
  const [isRunning, setIsRunning] = useState(false);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  const [runner] = useState(() => new TestRunner((runs) => {
    setTestRuns([...runs]);
  }));

  const handleRunAllTests = async () => {
    setIsRunning(true);
    setTestRuns([]);
    setSummary(null);
    runner.resetCancellations();

    try {
      const result = await runner.runAllTests();
      setSummary(result);
      setTestRuns(runner.getTestRuns());
      
      toast.success(`Tests completed: ${result.passed} passed, ${result.failed} failed`);
    } catch (error) {
      console.error("Test execution error:", error);
      toast.error("Failed to run tests");
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancelTest = (wizardId: string) => {
    runner.cancelTest(wizardId);
    toast.info("Test cancelled");
  };

  const handleCleanup = async () => {
    const confirm = window.confirm("Are you sure you want to delete all test reports? This cannot be undone.");
    if (!confirm) return;

    try {
      const { error } = await supabase
        .from('report')
        .delete()
        .like('slug', 'test-%');

      if (error) throw error;

      toast.success("Test reports cleaned up successfully");
      setTestRuns([]);
      setSummary(null);
    } catch (error) {
      console.error("Cleanup error:", error);
      toast.error("Failed to clean up test reports");
    }
  };

  const getStatusIcon = (status: TestRun['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'running':
        return <Clock className="h-5 w-5 text-blue-500 animate-spin" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: TestRun['status']) => {
    const variants = {
      passed: 'default' as const,
      failed: 'destructive' as const,
      running: 'secondary' as const,
      pending: 'outline' as const,
      skipped: 'outline' as const,
    };

    return <Badge variant={variants[status]}>{status.toUpperCase()}</Badge>;
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Report Generation Test Bot</h2>
            <p className="text-muted-foreground mt-1">
              Generate actual reports for all wizard types to validate output quality
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleCleanup}
              variant="outline"
              disabled={isRunning || testRuns.length === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clean Up Tests
            </Button>
            <Button
              onClick={handleRunAllTests}
              disabled={isRunning}
              size="lg"
            >
              <PlayCircle className="h-4 w-4 mr-2" />
              {isRunning ? "Generating Reports..." : "Generate Test Reports"}
            </Button>
          </div>
        </div>

        {summary && (
          <Card className="p-4 bg-muted/50">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold">{summary.totalTests}</div>
                <div className="text-sm text-muted-foreground">Total Tests</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-500">{summary.passed}</div>
                <div className="text-sm text-muted-foreground">Passed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-500">{summary.failed}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{Math.round(summary.totalDurationMs / 1000)}s</div>
                <div className="text-sm text-muted-foreground">Duration</div>
              </div>
            </div>
          </Card>
        )}

        {testRuns.length > 0 ? (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Test Results</h3>
            {testRuns.map((testRun) => (
              <Card key={testRun.id} className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(testRun.status)}
                      <div>
                        <div className="font-semibold">{testRun.wizardName}</div>
                        <div className="text-sm text-muted-foreground">{testRun.wizardSlug}</div>
                      </div>
                    </div>
                  <div className="flex items-center gap-2">
                    {testRun.durationMs && (
                      <span className="text-sm text-muted-foreground">
                        {Math.round(testRun.durationMs / 1000)}s
                      </span>
                    )}
                    {getStatusBadge(testRun.status)}
                    
                    {testRun.status === 'running' && (
                      <Button 
                        onClick={() => handleCancelTest(testRun.wizardId)} 
                        variant="outline" 
                        size="sm"
                        className="text-red-500 hover:text-red-600"
                      >
                        <XCircle className="h-3 w-3 mr-1" />
                        Cancel
                      </Button>
                    )}
                    
                    {testRun.reportSlug && (
                      <Button asChild variant="outline" size="sm">
                        <Link to={`/reports/${testRun.reportSlug}`} target="_blank">
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View Report
                        </Link>
                      </Button>
                    )}
                  </div>
                  </div>

                  {testRun.validationResult && (
                    <div className="space-y-2 pl-8">
                      <div className="text-sm font-medium">Validation Results:</div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          {testRun.validationResult.checklist.hasContent ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span>Has Content</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {testRun.validationResult.checklist.hasTitle ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span>Has Title</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {testRun.validationResult.checklist.hasValidStructure ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span>Valid Structure</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {testRun.validationResult.checklist.generatedSuccessfully ? (
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span>Generated Successfully</span>
                        </div>
                      </div>
                      {testRun.validationResult.metadata && (
                        <div className="text-xs text-muted-foreground mt-2">
                          {testRun.validationResult.metadata.sectionCount && (
                            <span>Sections: {testRun.validationResult.metadata.sectionCount} • </span>
                          )}
                          {testRun.validationResult.metadata.wordCount && (
                            <span>Words: {testRun.validationResult.metadata.wordCount} • </span>
                          )}
                          {testRun.validationResult.metadata.hasCharts && (
                            <span>Has Charts</span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {testRun.errors.length > 0 && (
                    <div className="space-y-1 pl-8">
                      <div className="text-sm font-medium text-red-500">Errors:</div>
                      {testRun.errors.map((error, idx) => (
                        <div key={idx} className="text-sm text-red-500 bg-red-50 dark:bg-red-950/20 p-2 rounded">
                          {error}
                        </div>
                      ))}
                    </div>
                  )}

                  {testRun.logs.length > 0 && (
                    <details className="pl-8">
                      <summary className="text-sm font-medium cursor-pointer">Logs ({testRun.logs.length})</summary>
                      <div className="mt-2 space-y-1 max-h-40 overflow-y-auto">
                        {testRun.logs.map((log, idx) => (
                          <div key={idx} className="text-xs text-muted-foreground font-mono">
                            {log}
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center text-muted-foreground">
            <PlayCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No tests have been run yet. Click "Generate Test Reports" to start.</p>
          </Card>
        )}
      </div>
    </Card>
  );
}
