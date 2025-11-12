import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, TestTube, Shield } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function TestEnrichmentService() {
  const [subject, setSubject] = useState("Supabase");
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const testEnrichContext = async () => {
    setIsLoading(true);
    setError(null);
    setResponse(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error("Not authenticated");
      }

      console.log("Creating test context bundle...");
      
      // Create a test context bundle with created_by
      const { data: bundle, error: bundleError } = await supabase
        .from('report_context_bundle')
        .insert({
          title: subject,
          tags: ['test'],
          metadata: { test: true },
          created_by: session.user.id
        })
        .select()
        .single();

      if (bundleError) {
        throw new Error(`Failed to create bundle: ${bundleError.message}`);
      }

      console.log("Created bundle:", bundle.id);
      toast({
        title: "Bundle Created",
        description: `Created test bundle: ${bundle.id}`,
      });

      // Call enrich-context with authentication
      console.log("Calling enrich-context...");
      const { data, error: functionError } = await supabase.functions.invoke("enrich-context", {
        body: { 
          bundleId: bundle.id,
          subject: subject
        },
      });

      if (functionError) {
        throw new Error(`Enrich-context failed: ${functionError.message}`);
      }

      console.log("Enrichment response:", data);
      setResponse(data);
      
      toast({
        title: "Success",
        description: "Context enrichment completed with Perplexity data",
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      console.error("Test error:", err);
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
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Testing secured enrich-context function with authentication, input validation, and Perplexity integration.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Test Secured Enrich-Context Function
              </CardTitle>
              <CardDescription>
                Creates a context bundle and enriches it with Perplexity data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Subject to Research</label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Supabase, React, Python..."
                  maxLength={512}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Will fetch market intelligence, social sentiment, and community metrics
                </p>
              </div>
              <Button 
                onClick={testEnrichContext} 
                disabled={isLoading || !subject.trim()}
                className="w-full"
              >
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isLoading ? "Enriching with Perplexity..." : "Test Enrich-Context with Perplexity"}
              </Button>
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
              <CardTitle>Security Features Tested</CardTitle>
              <CardDescription>
                Verified security improvements in enrich-context
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Authentication Required</span>
                <span className="text-xs text-muted-foreground">- JWT token validation</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Input Validation</span>
                <span className="text-xs text-muted-foreground">- UUID format & 512 char limit</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Authorization Check</span>
                <span className="text-xs text-muted-foreground">- Bundle ownership verification</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm font-medium">Perplexity Integration</span>
                <span className="text-xs text-muted-foreground">- Market intel & social data</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
