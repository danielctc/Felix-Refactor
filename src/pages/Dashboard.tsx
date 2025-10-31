import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, RefreshCw } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import C1Component, { type C1ReportData } from "@/components/C1Component";
import { supabase } from "@/integrations/supabase/client";
import { fetchDashboardBySlug } from "@/lib/reports";

const DASHBOARD_QUERY_KEY = "dashboard";

export default function Dashboard() {
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  const {
    data: dashboard,
    isLoading,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: [DASHBOARD_QUERY_KEY, slug],
    queryFn: async () => {
      if (!slug) throw new Error("Missing dashboard slug");
      return fetchDashboardBySlug(slug);
    },
    enabled: Boolean(slug),
    refetchOnWindowFocus: false,
  });

  const rebuildMutation = useMutation({
    mutationFn: async () => {
      if (!slug) throw new Error("Missing dashboard slug");
      const { data, error } = await supabase.functions.invoke("build", {
        body: {
          slug,
          subject: `Regenerate report for ${slug}`,
        },
      });

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: () => {
      if (slug) {
        queryClient.invalidateQueries({ queryKey: [DASHBOARD_QUERY_KEY, slug] });
      }
    },
  });

  const parsedResponse = useMemo(() => {
    if (!dashboard || typeof dashboard.c1_response !== "object") {
      return null;
    }

    return dashboard.c1_response as C1ReportData;
  }, [dashboard]);

  const lastUpdated = useMemo(() => {
    if (!dashboard?.updated_at) return null;
    try {
      const parsed = new Date(dashboard.updated_at);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    } catch (err) {
      console.error("Failed to parse dashboard updated_at", err);
      return null;
    }
  }, [dashboard?.updated_at]);

  const rebuildError = rebuildMutation.error as { message?: string } | null;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            {slug ? (
              <p className="text-muted-foreground mt-2">
                Showing the latest build for <span className="font-medium text-foreground">{slug}</span>
                {lastUpdated && (
                  <span className="block text-sm text-muted-foreground">
                    Updated {lastUpdated.toLocaleString()}
                  </span>
                )}
              </p>
            ) : (
              <p className="text-muted-foreground mt-2">
                Provide a report slug in the URL to load a dashboard canvas.
              </p>
            )}
          </div>

          <Button
            variant="secondary"
            onClick={() => rebuildMutation.mutate()}
            disabled={!slug || rebuildMutation.isPending}
          >
            {rebuildMutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Refresh report
          </Button>
        </div>

        {!slug && (
          <Alert>
            <AlertTitle>Missing slug</AlertTitle>
            <AlertDescription>
              Use a dashboard URL such as <code>/d/example</code> to load report data.
            </AlertDescription>
          </Alert>
        )}

        {isLoading ? (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base font-medium">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading report data
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Fetching the latest canvas build…</p>
            </CardContent>
          </Card>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load report</AlertTitle>
            <AlertDescription>
              {error instanceof Error && error.message
                ? error.message
                : "We couldn't fetch the dashboard data. Please try again."}
            </AlertDescription>
          </Alert>
        ) : dashboard ? (
          <>
            {dashboard.is_stale && (
              <Alert className="border-amber-500/50 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/10 dark:text-amber-100">
                <AlertTitle>Stale data</AlertTitle>
                <AlertDescription>
                  The cached report is flagged as stale. Use the refresh control to rebuild it.
                </AlertDescription>
              </Alert>
            )}

            {rebuildMutation.isError && (
              <Alert variant="destructive">
                <AlertTitle>Refresh failed</AlertTitle>
                <AlertDescription>
                  {rebuildError?.message || "We couldn't rebuild the report. Please try again."}
                </AlertDescription>
              </Alert>
            )}

            <C1Component data={parsedResponse} />
          </>
        ) : (
          <Alert>
            <AlertTitle>No report found</AlertTitle>
            <AlertDescription>
              We couldn't find a dashboard build for this slug. Try refreshing or building a new report.
            </AlertDescription>
          </Alert>
        )}

        {isFetching && !isLoading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Updating…
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
