import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, LineChart, TrendingUp, Activity, FileText, Wand2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

export default function AdminPromptAnalytics() {
  const { isAdmin, loading: adminLoading } = useRequireAdmin();

  // Fetch prompt usage statistics
  const { data: promptStats, isLoading: promptsLoading } = useQuery({
    queryKey: ["prompt-analytics"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("prompt")
        .select("id, version, scope, practice_area, usage_count, last_used_at, created_at, is_active")
        .order("usage_count", { ascending: false });

      if (error) throw error;
      return data as any[];
    },
  });

  // Fetch wizard usage statistics
  const { data: wizardStats, isLoading: wizardsLoading } = useQuery({
    queryKey: ["wizard-analytics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_wizards")
        .select("id, name, slug, wizard_type, usage_count, last_used_at, created_at, is_published")
        .order("usage_count", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  // Fetch report quality scores
  const { data: qualityScores, isLoading: qualityLoading } = useQuery({
    queryKey: ["quality-scores"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_quality_scores")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;
      return data;
    },
  });

  // Fetch reports with prompt/wizard tracking
  const { data: recentReports, isLoading: reportsLoading } = useQuery({
    queryKey: ["reports-with-prompts"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("report")
        .select("id, slug, title, created_at, prompt_id, wizard_id, credits_used")
        .not("prompt_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data as any[];
    },
  });

  if (adminLoading || !isAdmin) {
    return null;
  }

  const isLoading = promptsLoading || wizardsLoading || qualityLoading || reportsLoading;

  // Calculate statistics
  const totalPrompts = promptStats?.length || 0;
  const activePrompts = promptStats?.filter(p => p.is_active).length || 0;
  const totalWizards = wizardStats?.length || 0;
  const publishedWizards = wizardStats?.filter(w => w.is_published).length || 0;
  
  const mostUsedPrompt = promptStats?.[0];
  const mostUsedWizard = wizardStats?.[0];

  const avgQualityScore = qualityScores?.length
    ? (qualityScores.reduce((sum, s) => sum + (s.overall_score || 0), 0) / qualityScores.length).toFixed(2)
    : "N/A";

  const reportsThisWeek = recentReports?.filter(r => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return new Date(r.created_at) > weekAgo;
  }).length || 0;

  return (
    <DashboardPage
      title="Prompt Analytics"
      description="Usage statistics, quality metrics, and performance insights for prompts and wizards"
      breadcrumbs={[
        { label: "Admin", href: "/admin/settings" },
        { label: "Prompts", href: "/admin/prompts" },
        { label: "Analytics" },
      ]}
    >
      <div className="space-y-6">
        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Prompts</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{totalPrompts}</div>
                  <p className="text-xs text-muted-foreground">
                    {activePrompts} active
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Wizards</CardTitle>
              <Wand2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{totalWizards}</div>
                  <p className="text-xs text-muted-foreground">
                    {publishedWizards} published
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Quality Score</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{avgQualityScore}</div>
                  <p className="text-xs text-muted-foreground">
                    Out of 10
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Reports This Week</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <>
                  <div className="text-2xl font-bold">{reportsThisWeek}</div>
                  <p className="text-xs text-muted-foreground">
                    Last 7 days
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Top Performers */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Most Used Prompt
              </CardTitle>
              <CardDescription>Highest usage count among all prompts</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : mostUsedPrompt ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{mostUsedPrompt.version}</span>
                    <Badge>{mostUsedPrompt.scope}</Badge>
                  </div>
                  <div className="text-2xl font-bold">{mostUsedPrompt.usage_count || 0} reports</div>
                  {mostUsedPrompt.last_used_at && (
                    <p className="text-xs text-muted-foreground">
                      Last used {formatDistanceToNow(new Date(mostUsedPrompt.last_used_at))} ago
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No usage data yet</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wand2 className="h-5 w-5" />
                Most Used Wizard
              </CardTitle>
              <CardDescription>Highest usage count among all wizards</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <Skeleton className="h-20 w-full" />
              ) : mostUsedWizard ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{mostUsedWizard.name}</span>
                    <Badge variant="secondary">{mostUsedWizard.wizard_type}</Badge>
                  </div>
                  <div className="text-2xl font-bold">{mostUsedWizard.usage_count || 0} reports</div>
                  {mostUsedWizard.last_used_at && (
                    <p className="text-xs text-muted-foreground">
                      Last used {formatDistanceToNow(new Date(mostUsedWizard.last_used_at))} ago
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No usage data yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Prompt Usage Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart className="h-5 w-5" />
              Prompt Usage Breakdown
            </CardTitle>
            <CardDescription>Usage statistics for all prompts</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Prompt Version</TableHead>
                    <TableHead>Scope</TableHead>
                    <TableHead>Practice Area</TableHead>
                    <TableHead className="text-right">Reports Generated</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promptStats && promptStats.length > 0 ? (
                    promptStats.map((prompt) => (
                      <TableRow key={prompt.id}>
                        <TableCell className="font-medium">{prompt.version}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{prompt.scope}</Badge>
                        </TableCell>
                        <TableCell>
                          {prompt.practice_area ? (
                            <Badge variant="secondary">{prompt.practice_area}</Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {prompt.usage_count || 0}
                        </TableCell>
                        <TableCell>
                          {prompt.last_used_at ? (
                            <span className="text-sm text-muted-foreground">
                              {formatDistanceToNow(new Date(prompt.last_used_at))} ago
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={prompt.is_active ? "default" : "secondary"}>
                            {prompt.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No prompt data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Wizard Usage Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LineChart className="h-5 w-5" />
              Wizard Usage Breakdown
            </CardTitle>
            <CardDescription>Usage statistics for all custom wizards</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Wizard Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead className="text-right">Reports Generated</TableHead>
                    <TableHead>Last Used</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {wizardStats && wizardStats.length > 0 ? (
                    wizardStats.map((wizard) => (
                      <TableRow key={wizard.id}>
                        <TableCell className="font-medium">{wizard.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{wizard.wizard_type}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {wizard.slug}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {wizard.usage_count || 0}
                        </TableCell>
                        <TableCell>
                          {wizard.last_used_at ? (
                            <span className="text-sm text-muted-foreground">
                              {formatDistanceToNow(new Date(wizard.last_used_at))} ago
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={wizard.is_published ? "default" : "secondary"}>
                            {wizard.is_published ? "Published" : "Draft"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No wizard data available
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardPage>
  );
}
