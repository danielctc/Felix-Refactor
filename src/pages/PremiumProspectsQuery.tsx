import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Loader2, Lightbulb } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function PremiumProspectsQuery() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [datasetName, setDatasetName] = useState("");
  const [query, setQuery] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("parallel-prospect-query", {
        body: {
          name: datasetName,
          query: query,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Dataset Creation Started",
        description: "Your query is being processed. You'll be redirected to view results.",
      });
      navigate(`/premium/prospects/${data.datasetId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Query Failed",
        description: error.message || "Failed to create dataset",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!datasetName.trim()) {
      toast({
        title: "Dataset Name Required",
        description: "Please provide a name for your dataset",
        variant: "destructive",
      });
      return;
    }

    if (!query.trim()) {
      toast({
        title: "Query Required",
        description: "Please provide a search query",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate();
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Create Dataset from Query"
        description="Describe what companies you're looking for and we'll find and enrich them for you"
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Prospects", href: "/premium/prospects" },
          { label: "Create from Query" },
        ]}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Info Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <Lightbulb className="h-5 w-5 text-primary mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium mb-1">How it works</p>
                  <p className="text-sm text-muted-foreground mb-2">
                    Describe the type of companies you want to find. We'll search, validate, and enrich them with
                    company details, contacts, funding data, and more.
                  </p>
                  <div className="mt-3 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Example queries:</p>
                    <ul className="text-xs text-muted-foreground space-y-0.5 ml-4">
                      <li>• "UK AI startups with Series A funding and 20-50 employees"</li>
                      <li>• "Healthcare companies founded by former FAANG engineers"</li>
                      <li>• "B2B SaaS in fintech with $5M-$20M revenue and offices in London"</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Query Form */}
          <Card>
            <CardHeader>
              <CardTitle>Dataset Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="dataset-name">Dataset Name</Label>
                <Input
                  id="dataset-name"
                  placeholder="e.g., UK Climate Tech Series A"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="query">Search Query</Label>
                <Textarea
                  id="query"
                  placeholder="Describe the companies you want to find..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="mt-2 min-h-[120px]"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Be as specific as possible about company stage, location, industry, size, and any other criteria
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <Button
            type="submit"
            disabled={createMutation.isPending || !datasetName.trim() || !query.trim()}
            className="w-full md:w-auto"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating Dataset...
              </>
            ) : (
              "Create Dataset"
            )}
          </Button>
        </form>
      </DashboardPage>
    </DashboardLayout>
  );
}
