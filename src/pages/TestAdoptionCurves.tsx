import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdoptionCurves } from "@/components/report-studio/AdoptionCurves";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function TestAdoptionCurves() {
  const [technology, setTechnology] = useState("IBM Power Systems");
  const [industry, setIndustry] = useState("Enterprise Infrastructure");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);

  const handleAnalyze = async () => {
    setLoading(true);
    setAnalysis(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('analyze-adoption-stage', {
        body: { technology, industry, context }
      });

      if (error) throw error;

      console.log('Analysis result:', data);
      setAnalysis(data);
      toast.success("Analysis complete!");
    } catch (error) {
      console.error('Error:', error);
      toast.error(error instanceof Error ? error.message : "Failed to analyze adoption stage");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Test Adoption Curves"
        description="Test the AI-powered technology adoption analysis"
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
                <Label htmlFor="industry">Industry (optional)</Label>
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

              <Button 
                onClick={handleAnalyze} 
                disabled={loading || !technology.trim()}
                className="w-full"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Analyze Adoption Stage
              </Button>
            </CardContent>
          </Card>

          {analysis && (
            <AdoptionCurves
              analysis={analysis}
              title={`${technology} Adoption Analysis`}
              description="AI-powered analysis of technology adoption lifecycle"
            />
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
