import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Award, Users } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardQuickActions } from "@/components/DashboardQuickActions";
import { HeroArtwork } from "@/components/HeroArtwork";
import { useAppSettings } from "@/components/useAppSettings";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useReports } from "@/features/reports/hooks";
import { FeaturedReports } from "@/features/reports/FeaturedReports";
import { AdSlot } from "@/features/advertisements";
import { AnalyticsSnapshot } from "@/components/report-studio/AnalyticsSnapshot";
import { cn } from "@/lib/utils";

interface RecentReportsProps {
  className?: string;
}

function RecentReports({ className }: RecentReportsProps) {
  const { data: reports = [], isPending } = useReports();
  const recentReports = reports.slice(0, 4);
  const gridClasses = cn("grid gap-4 md:grid-cols-2", className);

  if (isPending) {
    return (
      <div className={gridClasses}>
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
    );
  }

  if (recentReports.length === 0) {
    return (
      <div className={gridClasses}>
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">No saved reports yet</CardTitle>
            <CardDescription>
              Build a report and save it to track updates from this workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary">
              <Link to="/reports/build">Create report</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={gridClasses}>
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
  const { data: appSettings, isPending: settingsPending } = useAppSettings();

  const dashboardHeroImageUrl =
    appSettings?.dashboardHeroImageUrl ?? appSettings?.heroImageUrl ?? undefined;
  const dashboardHeroImageAlt =
    appSettings?.dashboardHeroImageAlt ?? appSettings?.heroImageAlt ?? "Canvas Lens dashboard hero";
  const dashboardSecondaryImageUrl =
    appSettings?.dashboardSecondaryImageUrl ??
    appSettings?.landingSecondaryImageUrl ??
    appSettings?.heroImageUrl ??
    undefined;
  const dashboardSecondaryImageAlt =
    appSettings?.dashboardSecondaryImageAlt ??
    appSettings?.landingSecondaryImageAlt ??
    appSettings?.heroImageAlt ??
    "Canvas Lens dashboard tile";

  return (
    <DashboardLayout contentClassName="grid auto-rows-[minmax(220px,auto)] gap-6 md:grid-cols-6 lg:grid-cols-12 pb-8">
      <div className="order-1 md:col-span-6 lg:col-span-7 lg:row-span-2 animate-fade-in" style={{ animationDelay: '100ms', animationFillMode: 'both' }}>
        <DashboardHero className="h-full" />
      </div>

      <div className="order-2 md:col-span-6 lg:col-span-5 lg:row-span-2 animate-fade-in" style={{ animationDelay: '200ms', animationFillMode: 'both' }}>
        <div className="relative h-full overflow-hidden rounded-3xl">
          <HeroArtwork
            imageUrl={dashboardHeroImageUrl}
            videoUrl={appSettings?.heroVideoUrl ?? undefined}
            imageAlt={dashboardHeroImageAlt}
            isLoading={settingsPending}
            size="fill"
            className="h-full shadow-lg"
          />
          <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 max-w-sm rounded-2xl bg-background/85 backdrop-blur-sm px-4 py-3 text-xs text-muted-foreground">
            <span className="text-sm font-semibold text-foreground">Latest analyst walkthrough</span>
            <span>Watch the newest build pattern and borrow its prompts for your next report.</span>
          </div>
        </div>
      </div>

      <section className="order-3 flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md md:col-span-6 lg:col-span-7 lg:row-span-2 animate-fade-in hover-scale" style={{ animationDelay: '300ms', animationFillMode: 'both' }}>
        <div className="space-y-3">
          <Badge variant="outline" className="border-primary/40 text-primary">
            Build faster
          </Badge>
          <h2 className="text-2xl font-semibold tracking-tight">Quick starts & templates</h2>
          <p className="text-sm text-muted-foreground">
            Launch comparison, vendor, technology, and practice flows pre-loaded with analyst guardrails.
          </p>
        </div>
        <div className="mt-6 flex-1 overflow-y-auto">
          <DashboardQuickActions className="space-y-6" maxFeatured={2} maxQuickStart={4} />
        </div>
      </section>

      <div className="order-4 md:col-span-6 lg:col-span-5 animate-fade-in" style={{ animationDelay: '350ms', animationFillMode: 'both' }}>
        <div className="relative h-full overflow-hidden rounded-3xl">
          <HeroArtwork
            imageUrl={dashboardSecondaryImageUrl}
            imageAlt={dashboardSecondaryImageAlt}
            isLoading={settingsPending}
            size="portrait"
            className="h-full shadow-lg"
          />
          <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 flex flex-col gap-1 rounded-2xl bg-background/85 backdrop-blur-sm px-4 py-3 text-xs text-muted-foreground">
            <span className="text-sm font-semibold text-foreground">Evidence runway</span>
            <span>Track telemetry, partner sentiment, and source freshness without leaving this workspace.</span>
          </div>
        </div>
      </div>

      <section className="order-5 rounded-3xl border bg-card/90 p-6 shadow-md md:col-span-6 lg:col-span-7 animate-fade-in" style={{ animationDelay: '400ms', animationFillMode: 'both' }}>
        <FeaturedReports
          type="analyst_pick"
          title="Analyst Pick"
          icon={<Award className="h-5 w-5 text-primary" />}
          limit={3}
          className="space-y-6"
        />
      </section>

      <div className="order-6 md:col-span-6 lg:col-span-5 animate-fade-in" style={{ animationDelay: '450ms', animationFillMode: 'both' }}>
        <AnalyticsSnapshot className="h-full" />
      </div>

      <section className="order-7 rounded-3xl border bg-card/90 p-6 shadow-md md:col-span-6 lg:col-span-7 animate-fade-in" style={{ animationDelay: '500ms', animationFillMode: 'both' }}>
        <FeaturedReports
          type="community_pick"
          title="Community Pick"
          icon={<Users className="h-5 w-5 text-primary" />}
          limit={3}
          className="space-y-6"
        />
      </section>

      <aside className="order-8 flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md md:col-span-6 lg:col-span-5 animate-fade-in" style={{ animationDelay: '550ms', animationFillMode: 'both' }}>
        <div className="space-y-3">
          <Badge variant="outline" className="border-accent/40 text-accent-foreground">
            Resources
          </Badge>
          <h3 className="text-xl font-semibold tracking-tight">Getting Started</h3>
          <p className="text-sm text-muted-foreground">
            New to Canvas Lens? Learn how to build powerful reports with our comprehensive guides and video tutorials.
          </p>
        </div>
        <div className="mt-6 space-y-3">
          <Button variant="outline" className="w-full justify-start hover-scale" asChild>
            <Link to="/reports/build">
              <span className="mr-2">📊</span> Create Your First Report
            </Link>
          </Button>
          <Button variant="outline" className="w-full justify-start hover-scale" asChild>
            <Link to="/dashboards">
              <span className="mr-2">📈</span> Explore Dashboards
            </Link>
          </Button>
          <Button variant="outline" className="w-full justify-start hover-scale" asChild>
            <a href="https://docs.canvas-lens.com" target="_blank" rel="noopener noreferrer">
              <span className="mr-2">📚</span> View Documentation
            </a>
          </Button>
        </div>
      </aside>

      <section className="order-9 flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md md:col-span-6 lg:col-span-7 animate-fade-in" style={{ animationDelay: '600ms', animationFillMode: 'both' }}>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">Recent reports</h2>
          <p className="text-sm text-muted-foreground">
            Recently stored deliverables from this workspace. Open the reports page to export, email, or refresh them.
          </p>
        </div>
        <div className="mt-6">
          <RecentReports />
        </div>
      </section>

      <aside className="order-10 flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md md:col-span-6 lg:col-span-5 animate-fade-in" style={{ animationDelay: '650ms', animationFillMode: 'both' }}>
        <div className="space-y-3">
          <Badge variant="outline" className="border-secondary/40 text-secondary-foreground">
            Partner spotlight
          </Badge>
          <h3 className="text-xl font-semibold tracking-tight">Activate trusted delivery partners</h3>
          <p className="text-sm text-muted-foreground">
            Sponsored placements are capped and reviewed by analysts. Surface the next best partner for each report.
          </p>
        </div>
        <AdSlot placement="dashboard-hero" className="mt-6 flex justify-center" />
      </aside>
    </DashboardLayout>
  );
};

export default Index;
