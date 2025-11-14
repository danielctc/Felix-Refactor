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

function DashboardsContent() {
  const { user } = useDashboardAuth();
  const {
    data: dashboards = [],
    isPending,
    isError,
    error,
    refetch,
  } = useUserDashboards();

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboards</h1>
          <p className="text-muted-foreground">
            Personal and tenant dashboards you can access. Refresh a build to trigger a new analysis cycle.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline-hero" className="w-full sm:w-auto">
            <Link to="/reports/templates">
              <Plus className="mr-2 h-4 w-4 text-warning" />
              New dashboard
            </Link>
          </Button>
          <Button variant="ghost" onClick={() => refetch()} disabled={isPending}>
            <RefreshCcw className="mr-2 h-4 w-4 text-warning" />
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
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:gap-2">
          <div className="relative sm:flex-1">
            <Input 
              placeholder="Try searching for a slug or keyword" 
              className="pr-4 h-11 bg-background/50 border-border/50 focus:border-primary/50 transition-colors" 
            />
          </div>
          <Button asChild className="h-11 w-full sm:w-auto whitespace-nowrap" variant="hero">
            <Link to="/reports">Browse saved reports</Link>
          </Button>
        </CardContent>
      </Card>

      {isPending ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-warning" />
                Create Custom Reports
              </CardTitle>
              <CardDescription>
                Build tailored analysis reports in minutes. Our AI-powered wizard guides you through entity selection, comparison targets, and key questions to generate comprehensive insights.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline-hero" className="w-full">
                <Link to="/reports/templates">Browse Templates</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-gradient-to-br from-accent/5 to-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCcw className="h-5 w-5 text-warning" />
                Refresh & Rebuild
              </CardTitle>
              <CardDescription>
                Keep your dashboards current by triggering new analysis cycles. Refresh existing reports with updated data or rebuild them with new context and requirements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline-hero" className="w-full">
                <Link to="/reports">Browse All Reports</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-gradient-to-br from-muted/50 to-accent/5">
            <CardHeader>
              <CardTitle>Personalised Workspaces</CardTitle>
              <CardDescription>
                Each dashboard is a dedicated workspace for your analysis. Search by slug to quickly access your saved reports, comparisons, and vendor evaluations.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-primary/20 bg-gradient-to-br from-accent/5 to-muted/50">
            <CardHeader>
              <CardTitle>Tenant Collaboration</CardTitle>
              <CardDescription>
                Access dashboards shared across your organisation. Collaborate on vendor selections, technology evaluations, and strategic decisions with your team.
              </CardDescription>
            </CardHeader>
          </Card>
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
  );
}

const Dashboards = () => {
  return (
    <DashboardLayout>
      <DashboardsContent />
    </DashboardLayout>
  );
};

export default Dashboards;
