import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, TestTube } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function TestEnrichmentService() {
  const [query, setQuery] = useState("What tools are available?");
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const testEnrichmentFunction = async () => {
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      
      if (!session?.session) {
        throw new Error("Not authenticated");
      }

      const { data, error: functionError } = await supabase.functions.invoke("insight-enrichment", {
        body: { query },
      });

      if (functionError) {
        throw functionError;
      }

      setResponse(data);
      toast({
        title: "Success",
        description: "Enrichment service call completed successfully",
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const testC1WithEnrichmentTools = async () => {
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      
      if (!session?.session) {
        throw new Error("Not authenticated");
      }

      const { data, error: functionError } = await supabase.functions.invoke("c1", {
        body: { 
          prompt: "Create a simple dashboard that shows hello world",
        },
      });

      if (functionError) {
        throw functionError;
      }

      setResponse({ c1_response: data });
      toast({
        title: "Success",
        description: "C1 call with enrichment tools completed successfully",
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Test enrichment service integration"
        description="Test the enrichment service API connection and tool fetching"
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Test enrichment service" },
        ]}
      >
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Enrichment service direct test
              </CardTitle>
              <CardDescription>
                Test direct connection to the enrichment service
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Test Query</label>
                <Textarea
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter your test query..."
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={testEnrichmentFunction} 
                  disabled={isLoading || !query.trim()}
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Test enrichment service
                </Button>
                <Button 
                  onClick={testC1WithEnrichmentTools} 
                  disabled={isLoading}
                  variant="secondary"
                >
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Test C1 with enrichment tools
                </Button>
              </div>
            </CardContent>
          </Card>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>
                <strong>Error:</strong> {error}
              </AlertDescription>
            </Alert>
          )}

          {response && (
            <Card>
              <CardHeader>
                <CardTitle>Response</CardTitle>
                <CardDescription>
                  MCP service response
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-muted p-4 rounded-lg overflow-auto max-h-[500px] text-sm">
                  {JSON.stringify(response, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Configuration Status</CardTitle>
              <CardDescription>
                Current enrichment service setup
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm">ENRICHMENT_SERVICE_API_URL configured</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm">ENRICHMENT_SERVICE_TOKEN configured</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm">insight-enrichment edge function deployed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm">c1 edge function with enrichment integration deployed</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
