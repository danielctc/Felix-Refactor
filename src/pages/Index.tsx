import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { ShieldCheck } from "lucide-react";

import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardQuickActions } from "@/components/DashboardQuickActions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserDashboards } from "@/features/dashboards/hooks";
import { useReports } from "@/features/reports/hooks";

function DashboardSkeleton() {
  return (
    <Card className="border-dashed">
      <CardHeader className="space-y-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent className="space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/4" />
      </CardContent>
    </Card>
  );
}

function DashboardList() {
  const { user } = useDashboardAuth();
  const {
    data: dashboards = [],
    isPending,
    isError,
    error,
  } = useUserDashboards({ limit: 4 });

  if (isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <DashboardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader>
          <CardTitle className="text-base">Unable to load your dashboards</CardTitle>
          <CardDescription>
            {error instanceof Error ? error.message : "Please try again shortly."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (dashboards.length === 0) {
    return (
      <Card className="border-dashed">
        <CardHeader className="space-y-2">
          <CardTitle className="text-base">No personal dashboards yet</CardTitle>
          <CardDescription>
            Run your first build to create a workspace tailored to {user?.email ?? "your account"}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/reports/build">Open report builder</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {dashboards.map((dashboard) => {
        const updatedLabel = dashboard.updated_at
          ? formatDistanceToNow(new Date(dashboard.updated_at), { addSuffix: true })
          : "Recently";

        return (
          <Card key={dashboard.slug} className="flex flex-col border-border/60 bg-card/70">
            <CardHeader>
              <CardTitle className="text-lg">{dashboard.slug}</CardTitle>
              <CardDescription>
                Latest canvas refreshed {updatedLabel}. Open the workspace to view or rebuild the report.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex flex-wrap gap-2">
              <Button asChild variant="secondary">
                <Link to={`/d/${dashboard.slug}`}>Open workspace</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link
                  to={`/reports/build?prefill=regenerate&slug=${encodeURIComponent(dashboard.slug)}`}
                >
                  Rebuild
                </Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function RecentReports() {
  const { data: reports = [], isPending } = useReports();
  const recentReports = reports.slice(0, 4);

  if (isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <DashboardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (recentReports.length === 0) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">No saved reports yet</CardTitle>
          <CardDescription>Build a report and save it to track updates from this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="secondary">
            <Link to="/reports/build">Create report</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {recentReports.map((report) => {
        const updatedLabel = report.created_at
          ? formatDistanceToNow(new Date(report.created_at), { addSuffix: true })
          : "Recently";

        return (
          <Card key={report.id} className="border-border/60 bg-card/70">
            <CardHeader>
              <CardTitle className="text-lg">{report.slug}</CardTitle>
              <CardDescription>
                Saved {updatedLabel}. Use the actions menu in the reports view to export or email the summary.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex flex-wrap gap-2">
              <Button asChild variant="secondary">
                <Link to="/reports">View reports</Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

const Index = () => {
  const { isAdmin } = useDashboardAuth();

  return (
    <DashboardLayout>
      <div className="space-y-12">
        <DashboardHero />
        <DashboardQuickActions />

        {isAdmin && (
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-5 w-5 text-primary" />
                Admin Access
              </CardTitle>
              <CardDescription>
                You have administrator privileges. Access admin tools from the sidebar.
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">Recent reports</h2>
            <p className="text-sm text-muted-foreground">
              Recently stored deliverables from this workspace. Open the reports page to export, email, or refresh them.
            </p>
          </div>

          <RecentReports />
        </section>
      </div>
    </DashboardLayout>
  );
};

export default Index;
