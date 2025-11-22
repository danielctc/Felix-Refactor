import { useState } from "react";
import { Search, Loader2, ExternalLink } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type SearchResult = {
  title: string;
  excerpt: string;
  url: string;
  published_at?: string;
  relevance_score?: number;
};

export default function PremiumSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const { toast } = useToast();

  const searchMutation = useMutation({
    mutationFn: async (searchQuery: string) => {
      const { data, error } = await supabase.functions.invoke("parallel-search", {
        body: {
          query: searchQuery,
          max_results: 20,
        },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setResults(data.results || []);
      toast({
        title: "Search complete",
        description: `Found ${data.total || 0} results`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Search failed",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      searchMutation.mutate(query);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Semantic Search"
        description="Advanced web search with AI-powered excerpts and content extraction"
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Search" },
        ]}
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Search the Web</CardTitle>
              <CardDescription>
                Enter your search query to find relevant content with AI-powered excerpts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="flex gap-3">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter your search query..."
                  className="flex-1"
                  disabled={searchMutation.isPending}
                />
                <Button type="submit" disabled={searchMutation.isPending || !query.trim()}>
                  {searchMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4 mr-2" />
                  )}
                  Search
                </Button>
              </form>
            </CardContent>
          </Card>

          {searchMutation.isPending && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {results.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Showing {results.length} results
              </p>
              {results.map((result, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <CardTitle className="text-lg mb-1">{result.title}</CardTitle>
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline flex items-center gap-1"
                        >
                          {result.url}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      {result.relevance_score && (
                        <Badge variant="outline">
                          {Math.round(result.relevance_score * 100)}% match
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{result.excerpt}</p>
                    {result.published_at && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Published: {new Date(result.published_at).toLocaleDateString("en-GB")}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {!searchMutation.isPending && results.length === 0 && searchMutation.isSuccess && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No results found. Try a different query.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
