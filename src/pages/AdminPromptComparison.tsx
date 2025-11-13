import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AdminPromptComparison() {
  const [promptA, setPromptA] = useState<string>("");
  const [promptB, setPromptB] = useState<string>("");

  // Fetch all prompts
  const { data: prompts } = useQuery({
    queryKey: ["prompts-for-comparison"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompt")
        .select("*")
        .order("scope")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as any;
    },
  });

  // Fetch detailed data for selected prompts
  const { data: promptAData } = useQuery({
    queryKey: ["prompt-details", promptA],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompt")
        .select("*")
        .eq("id", promptA)
        .single();

      if (error) throw error;
      return data as any;
    },
    enabled: !!promptA,
  });

  const { data: promptBData } = useQuery({
    queryKey: ["prompt-details", promptB],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompt")
        .select("*")
        .eq("id", promptB)
        .single();

      if (error) throw error;
      return data as any;
    },
    enabled: !!promptB,
  });

  // Fetch usage stats for prompt A
  const { data: statsA } = useQuery({
    queryKey: ["prompt-stats", promptA],
    queryFn: async () => {
      if (!promptA) return null;
      const { data, error } = await supabase
        .from("report")
        .select("quality_score, created_at")
        .eq("prompt_id", promptA)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      
      const avgQuality = data.reduce((sum: number, r: any) => sum + (r.quality_score || 0), 0) / (data.length || 1);
      return {
        totalReports: data.length,
        avgQuality: avgQuality.toFixed(2),
      };
    },
    enabled: !!promptA,
  });

  const { data: statsB } = useQuery({
    queryKey: ["prompt-stats", promptB],
    queryFn: async () => {
      if (!promptB) return null;
      const { data, error } = await supabase
        .from("report")
        .select("quality_score, created_at")
        .eq("prompt_id", promptB)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      
      const avgQuality = data.reduce((sum: number, r: any) => sum + (r.quality_score || 0), 0) / (data.length || 1);
      return {
        totalReports: data.length,
        avgQuality: avgQuality.toFixed(2),
      };
    },
    enabled: !!promptB,
  });

  const calculateDifference = (a: number, b: number) => {
    const diff = ((a - b) / b) * 100;
    if (Math.abs(diff) < 1) return { icon: Minus, text: "~0%", color: "text-muted-foreground" };
    if (diff > 0) return { icon: TrendingUp, text: `+${diff.toFixed(1)}%`, color: "text-green-600" };
    return { icon: TrendingDown, text: `${diff.toFixed(1)}%`, color: "text-red-600" };
  };

  const groupedPrompts = prompts?.reduce((acc: any, prompt: any) => {
    if (!acc[prompt.scope]) acc[prompt.scope] = [];
    acc[prompt.scope].push(prompt);
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Prompt Version Comparison</h1>
          <p className="text-muted-foreground">
            Compare two prompt versions side-by-side with performance metrics
          </p>
        </div>

        <Alert>
          <ArrowLeftRight className="h-4 w-4" />
          <AlertDescription>
            Select two prompts to compare their content, configuration, and performance metrics. Use this to evaluate changes before activating new versions.
          </AlertDescription>
        </Alert>

        <Card>
          <CardHeader>
            <CardTitle>Select Prompts to Compare</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="promptA">Prompt A</Label>
                <Select value={promptA} onValueChange={setPromptA}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select first prompt" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(groupedPrompts || {}).map(([scope, prompts]: [string, any]) => (
                      <div key={scope}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                          {scope}
                        </div>
                        {prompts.map((prompt: any) => (
                          <SelectItem key={prompt.id} value={prompt.id}>
                            {prompt.version} {prompt.is_active && "(Active)"}
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="promptB">Prompt B</Label>
                <Select value={promptB} onValueChange={setPromptB}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select second prompt" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(groupedPrompts || {}).map(([scope, prompts]: [string, any]) => (
                      <div key={scope}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">
                          {scope}
                        </div>
                        {prompts.map((prompt: any) => (
                          <SelectItem key={prompt.id} value={prompt.id}>
                            {prompt.version} {prompt.is_active && "(Active)"}
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {promptAData && promptBData && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Performance Comparison</CardTitle>
                <CardDescription>Last 100 reports per prompt</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-6">
                  <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">Prompt A</p>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">{statsA?.totalReports || 0}</p>
                      <p className="text-sm">Reports</p>
                      <p className="text-xl font-semibold">{statsA?.avgQuality || "N/A"}</p>
                      <p className="text-sm">Avg Quality</p>
                    </div>
                  </div>

                  <div className="flex flex-col items-center justify-center">
                    <ArrowLeftRight className="h-8 w-8 text-muted-foreground mb-4" />
                    {statsA && statsB && (
                      <div className="text-center space-y-2">
                        {(() => {
                          const diff = calculateDifference(
                            parseFloat(statsA.avgQuality),
                            parseFloat(statsB.avgQuality)
                          );
                          const Icon = diff.icon;
                          return (
                            <div className={`flex items-center gap-1 ${diff.color}`}>
                              <Icon className="h-5 w-5" />
                              <span className="font-semibold">{diff.text}</span>
                            </div>
                          );
                        })()}
                        <p className="text-xs text-muted-foreground">Quality difference</p>
                      </div>
                    )}
                  </div>

                  <div className="text-center space-y-2">
                    <p className="text-sm text-muted-foreground">Prompt B</p>
                    <div className="space-y-1">
                      <p className="text-2xl font-bold">{statsB?.totalReports || 0}</p>
                      <p className="text-sm">Reports</p>
                      <p className="text-xl font-semibold">{statsB?.avgQuality || "N/A"}</p>
                      <p className="text-sm">Avg Quality</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Prompt A: {promptAData.version}</span>
                    {promptAData.is_active && <Badge>Active</Badge>}
                  </CardTitle>
                  <CardDescription>Scope: {promptAData.scope}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold">Content</Label>
                    <div className="mt-2 p-4 bg-muted rounded-lg">
                      <pre className="text-xs whitespace-pre-wrap font-mono">
                        {promptAData.content}
                      </pre>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Created:</span>
                      <p className="text-muted-foreground">
                        {new Date(promptAData.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium">Usage Count:</span>
                      <p className="text-muted-foreground">{promptAData.usage_count || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Prompt B: {promptBData.version}</span>
                    {promptBData.is_active && <Badge>Active</Badge>}
                  </CardTitle>
                  <CardDescription>Scope: {promptBData.scope}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-semibold">Content</Label>
                    <div className="mt-2 p-4 bg-muted rounded-lg">
                      <pre className="text-xs whitespace-pre-wrap font-mono">
                        {promptBData.content}
                      </pre>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Created:</span>
                      <p className="text-muted-foreground">
                        {new Date(promptBData.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium">Usage Count:</span>
                      <p className="text-muted-foreground">{promptBData.usage_count || 0}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        {(!promptA || !promptB) && (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-muted-foreground">
                Select two prompts above to see detailed comparison
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
