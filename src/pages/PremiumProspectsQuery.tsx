import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Copy, ArrowRight } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const CATEGORIES = [
  "Business Intelligence",
  "Small & Medium Businesses", 
  "Investing Sourcing",
  "Hobbies/Miscellaneous",
  "Academics/Research"
];

const EXAMPLE_QUERIES = [
  "Find all companies founded after 2020, and whose founders are former Google researchers.",
  "Small to medium UK technology companies, and their Marketing directors names and email address",
  "Healthcare startups with Series A funding and 20-50 employees in London",
  "B2B SaaS companies in fintech with revenue $5M-$20M and offices in Europe"
];

export default function PremiumProspectsQuery() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("parallel-prospect-query", {
        body: {
          query: query,
          category: selectedCategory,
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

  const handleSubmit = () => {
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
        title="Build a dataset from the web"
        description="Define your search criteria, and get back a structured table of matches"
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Prospects", href: "/premium/prospects" },
          { label: "FindAll" },
        ]}
      >
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Main Query Card */}
          <Card className="border-2">
            <CardContent className="pt-6 pb-4">
              <div className="space-y-4">
                <Textarea
                  placeholder="Find all"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="min-h-[100px] text-base resize-none border-0 p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                
                <div className="flex items-center justify-end">
                  <Button 
                    onClick={handleSubmit}
                    disabled={createMutation.isPending || !query.trim()}
                    className="rounded-full"
                  >
                    {createMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <Badge
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                className="cursor-pointer hover:bg-primary/10 transition-colors"
                onClick={() => setSelectedCategory(category === selectedCategory ? "" : category)}
              >
                {category}
              </Badge>
            ))}
          </div>

          {/* Example Queries */}
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-3">Example queries:</p>
            <div className="space-y-2">
              {EXAMPLE_QUERIES.map((example, idx) => (
                <div
                  key={idx}
                  className="group flex items-start gap-2 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => setQuery(example)}
                >
                  <p className="text-sm flex-1">{example}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="opacity-0 group-hover:opacity-100 transition-opacity h-auto p-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(example);
                      toast({
                        title: "Copied",
                        description: "Query copied to clipboard",
                      });
                    }}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
