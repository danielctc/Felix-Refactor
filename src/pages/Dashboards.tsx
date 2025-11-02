import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { RefreshCcw, Plus } from "lucide-react";

import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserDashboards } from "@/features/dashboards/hooks";

const Dashboards = () => {
  const { user } = useDashboardAuth();
  const {
    data: dashboards = [],
    isPending,
    isError,
    error,
    refetch,
  } = useUserDashboards();

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold">Dashboards</h1>
            <p className="text-muted-foreground">
              Personal and tenant dashboards you can access. Refresh a build to trigger a new analysis cycle.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link to="/reports/build">
                <Plus className="mr-2 h-4 w-4" />
                New dashboard
              </Link>
            </Button>
            <Button variant="ghost" onClick={() => refetch()} disabled={isPending}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Refresh list
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Find a dashboard</CardTitle>
              <CardDescription>
                Search by slug to open a workspace quickly. Matching canvases must belong to you or your tenant.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row">
            <Input placeholder="Try searching for a slug or keyword" className="sm:flex-1" />
            <Button asChild className="w-full sm:w-auto" variant="secondary">
              <Link to="/reports">Browse saved reports</Link>
            </Button>
          </CardContent>
        </Card>

        {isPending ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="border-dashed">
                <CardHeader className="space-y-2">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-4 w-48" />
                </CardHeader>
                <CardContent className="space-y-2">
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertTitle>Unable to load dashboards</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "Please try again after a moment."}
            </AlertDescription>
          </Alert>
        ) : dashboards.length === 0 ? (
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle>No dashboards yet</CardTitle>
              <CardDescription>
                Start a build to create a personalised workspace for {user?.email ?? "your account"}.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/reports/build">Open report builder</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {dashboards.map((dashboard) => {
              const updatedLabel = dashboard.updated_at
                ? formatDistanceToNow(new Date(dashboard.updated_at), { addSuffix: true })
                : "Recently";

              return (
                <Card key={dashboard.slug} className="flex flex-col border-border/60 bg-card/70">
                  <CardHeader>
                    <CardTitle className="text-lg">{dashboard.slug}</CardTitle>
                    <CardDescription>
                      Updated {updatedLabel}. Use the actions below to open the canvas or rebuild it with new context.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="mt-auto flex flex-wrap gap-2">
                    <Button asChild variant="secondary">
                      <Link to={`/d/${dashboard.slug}`}>Open workspace</Link>
                    </Button>
                    <Button asChild variant="ghost">
                      <Link to={`/reports/build?prefill=regenerate&slug=${encodeURIComponent(dashboard.slug)}`}>
                        Rebuild
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Dashboards;
