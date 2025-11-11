import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { AdoptionCurves } from "@/components/report-studio/AdoptionCurves";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const DEFAULT_BENCHMARKS = {
  "Enterprise Infrastructure": ["HP-UX", "Oracle Solaris", "x86 Servers", "Mainframes", "Cloud Infrastructure"],
  "Cloud Computing": ["AWS EC2", "Azure VMs", "Google Compute", "VMware", "OpenStack"],
  "Database": ["Oracle DB", "MySQL", "PostgreSQL", "MongoDB", "Redis"],
  "Web Framework": ["React", "Angular", "Vue.js", "Svelte", "jQuery"],
};

export default function TestAdoptionCurves() {
  const [technology, setTechnology] = useState("IBM Power Systems");
  const [industry, setIndustry] = useState("Enterprise Infrastructure");
  const [context, setContext] = useState("");
  const [customBenchmarks, setCustomBenchmarks] = useState("");
  const [enableBenchmarks, setEnableBenchmarks] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingBenchmarks, setLoadingBenchmarks] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [benchmarkAnalysis, setBenchmarkAnalysis] = useState<any>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setAnalysis(null);
    setBenchmarkAnalysis(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('analyze-adoption-stage', {
        body: { technology, industry, context }
      });

      if (error) throw error;

      console.log('Analysis result:', data);
      setAnalysis(data);
      toast.success("Analysis complete!");

      // If benchmarks enabled, fetch benchmark data
      if (enableBenchmarks) {
        await fetchBenchmarks(data);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to analyze adoption stage");
    } finally {
      setLoading(false);
    }
  };

  const fetchBenchmarks = async (primaryAnalysis?: any) => {
    setLoadingBenchmarks(true);
    
    try {
      const benchmarks = customBenchmarks 
        ? customBenchmarks.split(',').map(b => b.trim()).filter(Boolean)
        : DEFAULT_BENCHMARKS[industry as keyof typeof DEFAULT_BENCHMARKS] || [];

      const { data, error } = await supabase.functions.invoke('analyze-adoption-benchmarks', {
        body: { 
          technology, 
          industry,
          benchmarks 
        }
      });

      if (error) throw error;

      console.log('Benchmark analysis result:', data);
      setBenchmarkAnalysis(data);
      toast.success("Benchmark analysis complete!");
    } catch (error) {
      console.error('Error fetching benchmarks:', error);
      toast.error(error instanceof Error ? error.message : "Failed to analyze benchmarks");
    } finally {
      setLoadingBenchmarks(false);
    }
  };

  const suggestedBenchmarks = DEFAULT_BENCHMARKS[industry as keyof typeof DEFAULT_BENCHMARKS] || [];

  return (
    <DashboardLayout>
      <DashboardPage
        title="Test Adoption Curves"
        description="Test the AI-powered technology adoption analysis with industry benchmarks"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Test Adoption Curves" },
        ]}
      >
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Analyze Technology Adoption</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="technology">Technology Name</Label>
                <Input
                  id="technology"
                  value={technology}
                  onChange={(e) => setTechnology(e.target.value)}
                  placeholder="e.g., Kubernetes, Docker, React"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g., Cloud Infrastructure, Web Development"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="context">Additional Context (optional)</Label>
                <Input
                  id="context"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="Any additional context or requirements"
                />
              </div>

              <div className="space-y-4 pt-4 border-t border-border">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="benchmarks" 
                    checked={enableBenchmarks}
                    onCheckedChange={(checked) => setEnableBenchmarks(!!checked)}
                  />
                  <Label htmlFor="benchmarks" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Enable Industry Benchmark Comparison
                  </Label>
                </div>

                {enableBenchmarks && (
                  <div className="space-y-3 pl-6">
                    <div className="text-sm text-muted-foreground">
                      <p className="mb-2">Suggested benchmarks for {industry}:</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestedBenchmarks.map((b) => (
                          <span key={b} className="px-2 py-1 bg-secondary text-secondary-foreground rounded text-xs">
                            {b}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="custom-benchmarks">
                        Custom Benchmarks (comma-separated, optional)
                      </Label>
                      <Input
                        id="custom-benchmarks"
                        value={customBenchmarks}
                        onChange={(e) => setCustomBenchmarks(e.target.value)}
                        placeholder="e.g., Technology A, Technology B, Technology C"
                      />
                      <p className="text-xs text-muted-foreground">
                        Leave empty to use suggested benchmarks above
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <Button 
                onClick={handleAnalyze} 
                disabled={loading || loadingBenchmarks || !technology.trim()}
                className="w-full"
              >
                {(loading || loadingBenchmarks) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? "Analyzing..." : loadingBenchmarks ? "Loading Benchmarks..." : "Analyze Adoption Stage"}
              </Button>
            </CardContent>
          </Card>

          {analysis && (
            <>
              {loadingBenchmarks && (
                <Card className="p-6">
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    <p className="text-muted-foreground">Analyzing industry benchmarks...</p>
                  </div>
                </Card>
              )}
              
              <AdoptionCurves
                analysis={analysis}
                benchmarkAnalysis={benchmarkAnalysis}
                title={`${technology} Adoption Analysis`}
                description="AI-powered analysis of technology adoption lifecycle"
              />
            </>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
