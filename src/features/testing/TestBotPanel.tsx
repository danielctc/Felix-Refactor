import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Play, Square, CheckCircle2, XCircle, Clock, ExternalLink, Loader2 } from "lucide-react";
import { TestRunner } from "./testRunner";
import { TestRun, TestSummary } from "./types";
import { Link } from "react-router-dom";

export function TestBotPanel() {
  const [isRunning, setIsRunning] = useState(false);
  const [testRuns, setTestRuns] = useState<TestRun[]>([]);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  const [runner, setRunner] = useState<TestRunner | null>(null);

  const handleRunAllTests = async () => {
    setIsRunning(true);
    setTestRuns([]);
    setSummary(null);

    const newRunner = new TestRunner((testRun) => {
      setTestRuns(prev => {
        const index = prev.findIndex(t => t.wizardId === testRun.wizardId);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = testRun;
          return updated;
        }
        return [...prev, testRun];
      });
    });

    setRunner(newRunner);

    try {
      const result = await newRunner.runAllTests();
      setSummary(result);
      setTestRuns(newRunner.getTestRuns());
    } catch (error) {
      console.error('Test run failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const getStatusIcon = (status: TestRun['status']) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-destructive" />;
      case 'running':
        return <Loader2 className="h-5 w-5 text-primary animate-spin" />;
      case 'pending':
        return <Clock className="h-5 w-5 text-muted-foreground" />;
      default:
        return <Clock className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: TestRun['status']) => {
    const variants: Record<TestRun['status'], string> = {
      passed: 'bg-green-500/10 text-green-500 border-green-500/20',
      failed: 'bg-destructive/10 text-destructive border-destructive/20',
      running: 'bg-primary/10 text-primary border-primary/20',
      pending: 'bg-muted text-muted-foreground',
      skipped: 'bg-muted text-muted-foreground',
    };

    return (
      <Badge variant="outline" className={variants[status]}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Automated Test Bot</CardTitle>
              <CardDescription>
                Test all wizard types to validate report generation
              </CardDescription>
            </div>
            <Button
              onClick={handleRunAllTests}
              disabled={isRunning}
              size="lg"
            >
              {isRunning ? (
                <>
                  <Square className="mr-2 h-4 w-4" />
                  Running Tests...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Run All Tests
                </>
              )}
            </Button>
          </div>
        </CardHeader>

        {/* Summary */}
        {summary && (
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{summary.totalTests}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-500">{summary.passed}</div>
                <div className="text-sm text-muted-foreground">Passed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-destructive">{summary.failed}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{(summary.totalDurationMs / 1000).toFixed(1)}s</div>
                <div className="text-sm text-muted-foreground">Duration</div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Test Results */}
      {testRuns.length > 0 && (
        <div className="space-y-4">
          {testRuns.map((testRun) => (
            <Card key={testRun.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(testRun.status)}
                    <div>
                      <CardTitle className="text-lg">{testRun.wizardName}</CardTitle>
                      <CardDescription className="text-sm">{testRun.wizardSlug}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {testRun.durationMs && (
                      <span className="text-sm text-muted-foreground">
                        {(testRun.durationMs / 1000).toFixed(1)}s
                      </span>
                    )}
                    {getStatusBadge(testRun.status)}
                    {testRun.reportSlug && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                      >
                        <Link to={`/reports/${testRun.reportSlug}`} target="_blank">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>

              {(testRun.logs.length > 0 || testRun.errors.length > 0 || testRun.validationResult) && (
                <CardContent className="space-y-4">
                  {/* Validation Results */}
                  {testRun.validationResult && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold">Validation</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        {Object.entries(testRun.validationResult.checklist).map(([key, value]) => (
                          <div key={key} className="flex items-center gap-2">
                            {value ? (
                              <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-destructive" />
                            )}
                            <span className="text-muted-foreground">
                              {key.replace(/([A-Z])/g, ' $1').trim()}
                            </span>
                          </div>
                        ))}
                      </div>
                      {testRun.validationResult.warnings.length > 0 && (
                        <div className="text-sm text-yellow-600 dark:text-yellow-400">
                          ⚠️ {testRun.validationResult.warnings.join(', ')}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Errors */}
                  {testRun.errors.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-destructive mb-2">Errors</h4>
                      <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3">
                        {testRun.errors.map((error, i) => (
                          <div key={i} className="text-sm text-destructive">{error}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Logs */}
                  {testRun.logs.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2">Logs</h4>
                      <ScrollArea className="h-32 rounded-md border bg-muted/30 p-3">
                        <div className="space-y-1">
                          {testRun.logs.map((log, i) => (
                            <div key={i} className="text-xs font-mono text-muted-foreground">
                              {log}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}

      {testRuns.length === 0 && !isRunning && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Play className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              Click "Run All Tests" to start automated wizard testing
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
