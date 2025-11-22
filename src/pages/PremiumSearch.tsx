import { useState } from "react";
import { Search, Loader2, ExternalLink, Lightbulb, TrendingUp, FileSearch, Users } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
          {/* What is Semantic Search */}
          <Alert>
            <Lightbulb className="h-4 w-4" />
            <AlertDescription>
              <strong>Semantic search</strong> understands the meaning and context of your query, not just keywords. 
              It finds relevant content even when exact words don't match, making research faster and more comprehensive.
            </AlertDescription>
          </Alert>

          {/* Use Cases */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-3">
                <TrendingUp className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Market Research</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  "Latest trends in renewable energy adoption in Europe"
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <Users className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Competitive Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  "How are competitors positioning their SaaS products for SMBs?"
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <FileSearch className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Technical Research</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  "Best practices for implementing zero-trust security architecture"
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <Lightbulb className="h-5 w-5 mb-2 text-primary" />
                <CardTitle className="text-sm">Concept Discovery</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  "What are the key challenges in AI model deployment at scale?"
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Search Box */}
          <Card>
            <CardHeader>
              <CardTitle>Search the Web</CardTitle>
              <CardDescription>
                Ask questions naturally - semantic search understands context and intent
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleSubmit} className="flex gap-3">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., What are the emerging trends in B2B fintech for 2025?"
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
              
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-muted-foreground">Try:</span>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setQuery("What are the biggest cybersecurity threats facing enterprises today?")}
                  disabled={searchMutation.isPending}
                >
                  Cybersecurity threats
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setQuery("How is AI transforming customer service in retail?")}
                  disabled={searchMutation.isPending}
                >
                  AI in retail
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setQuery("What regulations affect cloud data storage in healthcare?")}
                  disabled={searchMutation.isPending}
                >
                  Healthcare compliance
                </Button>
              </div>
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
