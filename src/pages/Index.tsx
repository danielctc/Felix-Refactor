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
import { useBentoLayout } from "@/features/bento-layout";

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
        <Card className="border-dashed md:col-span-2">
          <CardHeader>
            <CardTitle>No reports yet</CardTitle>
            <CardDescription>
              Get started by creating your first report from the{" "}
              <Link to="/reports/build" className="underline text-primary">
                report wizard
              </Link>
              .
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className={gridClasses}>
      {recentReports.map((report) => (
        <Link key={report.slug} to={`/d/${report.slug}`}>
          <Card className="transition-all hover:border-primary/50 cursor-pointer h-full">
            <CardHeader className="space-y-1 pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base line-clamp-1">{report.title}</CardTitle>
              </div>
              <CardDescription className="line-clamp-2">
                {(report.content as any)?.summary || "View this report"}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Created {report.created_at ? formatDistanceToNow(new Date(report.created_at), { addSuffix: true }) : 'recently'}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

const Index = () => {
  const { data: appSettings, isPending: settingsPending } = useAppSettings();
  const { data: bentoLayout, isLoading: bentoLoading } = useBentoLayout();

  const dashboardHeroImageUrl =
    appSettings?.dashboardHeroImageUrl ?? appSettings?.heroImageUrl ?? undefined;
  const dashboardHeroImageAlt =
    appSettings?.dashboardHeroImageAlt ?? appSettings?.heroImageAlt ?? "Felix dashboard hero";
  const dashboardSecondaryImageUrl =
    appSettings?.dashboardSecondaryImageUrl ??
    appSettings?.landingSecondaryImageUrl ??
    appSettings?.heroImageUrl ??
    undefined;
  const dashboardSecondaryImageAlt =
    appSettings?.dashboardSecondaryImageAlt ??
    appSettings?.landingSecondaryImageAlt ??
    appSettings?.heroImageAlt ??
    "Felix dashboard tile";

  // Component mapping - maps component_id to actual JSX
  const renderBentoComponent = (componentId: string, order: number, gridSpan: string): React.ReactElement | null => {
    const animationDelay = `${order * 50 + 50}ms`;
    const baseClasses = `animate-fade-in`;
    const animationStyle = { animationDelay, animationFillMode: 'both' as const };
    const style = { ...animationStyle, order } as React.CSSProperties;
    
    // Find bento component data for per-component images
    const bentoComponent = bentoLayout?.find((c) => c.component_id === componentId);

    switch (componentId) {
      case 'hero-welcome':
        return (
          <div key={componentId} className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <DashboardHero className="h-full" />
          </div>
        );

      case 'hero-video':
        return (
          <div key={componentId} className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <div className="relative h-full overflow-hidden rounded-3xl">
              <HeroArtwork
                imageUrl={bentoComponent?.image_url ?? dashboardHeroImageUrl}
                videoUrl={bentoComponent?.video_url ?? appSettings?.heroVideoUrl ?? undefined}
                imageAlt={bentoComponent?.image_alt ?? dashboardHeroImageAlt}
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
        );

      case 'evidence-runway':
        return (
          <div key={componentId} className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <div className="relative h-full overflow-hidden rounded-3xl">
              <HeroArtwork
                imageUrl={bentoComponent?.image_url ?? dashboardSecondaryImageUrl}
                imageAlt={bentoComponent?.image_alt ?? dashboardSecondaryImageAlt}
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
        );

      case 'quick-start-templates':
        return (
          <section key={componentId} className={`${baseClasses} ${gridSpan} flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md hover-scale`} style={style} data-bento={componentId}>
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
        );

      case 'analyst-pick':
        return (
          <section key={componentId} className={`${baseClasses} ${gridSpan} rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
            <FeaturedReports
              type="analyst_pick"
              title="Analyst Pick"
              icon={<Award className="h-5 w-5 text-primary" />}
              limit={3}
              className="space-y-6"
            />
          </section>
        );

      case 'analytics-snapshot':
        return (
          <div key={componentId} className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <AnalyticsSnapshot className="h-full" />
          </div>
        );

      case 'community-pick':
        return (
          <section key={componentId} className={`${baseClasses} ${gridSpan} rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
            <FeaturedReports
              type="community_pick"
              title="Community Pick"
              icon={<Users className="h-5 w-5 text-primary" />}
              limit={3}
              className="space-y-6"
            />
          </section>
        );

      case 'getting-started':
        return (
          <aside key={componentId} className={`${baseClasses} ${gridSpan} flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md`} style={style} data-bento={componentId}>
            <div className="space-y-3">
              <Badge variant="outline" className="border-accent/40 text-accent-foreground">
                Resources
              </Badge>
              <h3 className="text-xl font-semibold tracking-tight">Getting Started</h3>
              <p className="text-sm text-muted-foreground">
                New to Felix? Learn how to build powerful reports with our comprehensive guides and video tutorials.
              </p>
            </div>
            <div className="mt-6 space-y-3">
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <Link to="/reports/build">
                  <span className="mr-2">📊</span> Launch Felix
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <Link to="/dashboards">
                  <span className="mr-2">📈</span> Launch Felix
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <a href="https://docs.canvas-lens.com" target="_blank" rel="noopener noreferrer">
                  <span className="mr-2">📚</span> Launch Felix
                </a>
              </Button>
            </div>
          </aside>
        );

      case 'recent-reports':
        return (
          <section key={componentId} className={`${baseClasses} ${gridSpan} flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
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
        );

      case 'partner-spotlight':
        return (
          <aside key={componentId} className={`${baseClasses} ${gridSpan} flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md`} style={style} data-bento={componentId}>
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
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout contentClassName="grid auto-rows-[minmax(240px,auto)] gap-4 md:gap-6 md:grid-cols-6 lg:grid-cols-12 pb-8">
      {bentoLoading || !bentoLayout ? (
        // Show loading skeletons while fetching layout
        Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="animate-pulse" style={{ order: i + 1 }}>
            <Skeleton className="h-full w-full rounded-3xl min-h-[240px]" />
          </div>
        ))
      ) : (
        // Render components in database order
        bentoLayout.map((component) =>
          renderBentoComponent(component.component_id, component.display_order, component.grid_span)
        )
      )}
    </DashboardLayout>
  );
};

export default Index;
