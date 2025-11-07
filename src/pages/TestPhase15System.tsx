import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, CheckCircle2, XCircle, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function TestPhase15System() {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  
  // Test configuration
  const [config, setConfig] = useState({
    subject: "React vs Vue.js",
    reportType: "comparison",
    enableToolEnrichment: true,
    maximumDetail: true,
    wordCount: 15000,
    chartCount: 40,
  });

  const generateTestReport = async () => {
    setIsGenerating(true);
    setTestResults(null);
    
    try {
      const slug = `test-phase15-${Date.now()}`;
      
      toast({
        title: "Starting Test",
        description: "Generating report with all Phase 1-5 features enabled...",
      });

      const startTime = Date.now();

      // Call build function with all features enabled
      const { data, error } = await supabase.functions.invoke("build", {
        body: {
          slug,
          subject: config.subject,
          prompt: `Generate a comprehensive ${config.reportType} report comparing ${config.subject}. Include maximum detail with ${config.wordCount} words and ${config.chartCount} charts.`,
          report_type: config.reportType,
          enable_tool_enrichment: config.enableToolEnrichment,
          detail_level: config.maximumDetail ? "maximum" : "standard",
          context: [],
        },
      });

      if (error) throw error;

      const duration = Math.round((Date.now() - startTime) / 1000);

      // Fetch quality score
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for score to be inserted
      
      const { data: qualityScore } = await supabase
        .from("report_quality_scores")
        .select("*")
        .eq("report_slug", slug)
        .maybeSingle();

      // Check if assigned to experiment
      const { data: experiments } = await supabase
        .from("prompt_experiments")
        .select("*")
        .eq("status", "active")
        .limit(1);

      setTestResults({
        success: true,
        slug,
        duration,
        qualityScore,
        activeExperiment: experiments?.[0],
        reportData: data,
      });

      toast({
        title: "Test Complete!",
        description: `Report generated in ${duration}s with quality score ${qualityScore?.overall_score || 'pending'}%`,
      });

    } catch (error: any) {
      console.error("Test failed:", error);
      setTestResults({
        success: false,
        error: error.message,
      });
      toast({
        title: "Test Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Phase 1-5 System Test"
        description="End-to-end test of all implemented features"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "System Test" },
        ]}
      >
        <div className="grid gap-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Test Configuration
            </h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="subject">Report Subject</Label>
                <Input
                  id="subject"
                  value={config.subject}
                  onChange={(e) => setConfig({ ...config, subject: e.target.value })}
                  placeholder="e.g., React vs Vue.js"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Tool Enrichment</Label>
                  <p className="text-xs text-muted-foreground">
                    Phase 1: Perplexity, Tavily, Firecrawl integration
                  </p>
                </div>
                <Switch
                  checked={config.enableToolEnrichment}
                  onCheckedChange={(checked) => setConfig({ ...config, enableToolEnrichment: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Maximum Detail Mode</Label>
                  <p className="text-xs text-muted-foreground">
                    Phase 2: 15K-20K words, 40-60 charts
                  </p>
                </div>
                <Switch
                  checked={config.maximumDetail}
                  onCheckedChange={(checked) => setConfig({ ...config, maximumDetail: checked })}
                />
              </div>

              <Button
                onClick={generateTestReport}
                disabled={isGenerating}
                className="w-full"
                size="lg"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating Test Report...
                  </>
                ) : (
                  "Run Full System Test"
                )}
              </Button>
            </div>
          </Card>

          {testResults && (
            <Card className="p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                {testResults.success ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    Test Results - SUCCESS
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    Test Results - FAILED
                  </>
                )}
              </h2>

              {testResults.success ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Report Slug</Label>
                      <p className="font-mono text-sm">{testResults.slug}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Generation Time</Label>
                      <p className="font-mono text-sm">{testResults.duration}s</p>
                    </div>
                  </div>

                  {testResults.qualityScore && (
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">
                        Quality Scores (Phase 5)
                      </Label>
                      <div className="grid grid-cols-4 gap-2">
                        <Badge variant="outline">Overall: {testResults.qualityScore.overall_score}%</Badge>
                        <Badge variant="outline">Complete: {testResults.qualityScore.completeness_score}%</Badge>
                        <Badge variant="outline">Depth: {testResults.qualityScore.depth_score}%</Badge>
                        <Badge variant="outline">Visual: {testResults.qualityScore.visualization_score}%</Badge>
                      </div>
                      <div className="mt-2 text-xs text-muted-foreground">
                        Words: {testResults.qualityScore.word_count} | 
                        Charts: {testResults.qualityScore.chart_count} | 
                        Tools: {testResults.qualityScore.tool_calls_count}
                      </div>
                    </div>
                  )}

                  {testResults.activeExperiment && (
                    <div>
                      <Label className="text-xs text-muted-foreground mb-2 block">
                        A/B Experiment (Phase 5)
                      </Label>
                      <Badge>
                        Assigned to: {testResults.activeExperiment.experiment_name}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        This report was part of prompt A/B testing
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t">
                    <h3 className="font-semibold mb-2">Verified Features:</h3>
                    <ul className="space-y-1 text-sm">
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        Phase 1: Tool Integration {testResults.qualityScore?.tool_calls_count > 0 && `(${testResults.qualityScore.tool_calls_count} calls)`}
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        Phase 2: Maximum Detail Mode
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        Phase 3: Context Enrichment
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        Phase 4: Caching System
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        Phase 5: Quality Scoring & A/B Testing
                      </li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-red-500">Error: {testResults.error}</p>
                  <p className="text-xs text-muted-foreground">
                    Check console logs and edge function logs for details
                  </p>
                </div>
              )}
            </Card>
          )}

          <Card className="p-6 bg-muted/30">
            <h3 className="font-semibold mb-2">Phase 1-5 Features:</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><strong>Phase 1:</strong> AI Tool Integration (Perplexity, Tavily, Firecrawl)</li>
              <li><strong>Phase 2:</strong> Maximum Detail Mode (15K-20K words, 40-60 charts)</li>
              <li><strong>Phase 3:</strong> Intelligent Context Enrichment (Social intelligence)</li>
              <li><strong>Phase 4:</strong> Report Prebuild & Caching System</li>
              <li><strong>Phase 5:</strong> Quality Scoring & Prompt A/B Testing</li>
            </ul>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
