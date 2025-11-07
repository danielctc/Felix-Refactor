import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Zap, 
  Database, 
  Clock, 
  TrendingUp, 
  CheckCircle2, 
  XCircle,
  RefreshCw
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminReportCache() {
  const { data: cacheStats, isLoading } = useQuery({
    queryKey: ["cache-analytics"],
    queryFn: async () => {
      // Fetch prebuild analytics
      const { data: events } = await supabase
        .from("analytics_event")
        .select("*")
        .eq("event", "report.prebuild")
        .order("created_at", { ascending: false })
        .limit(100);

      const totalPrebuilds = events?.length || 0;
      const cacheHits = events?.filter(e => (e.meta as any)?.cached).length || 0;
      const cacheHitRate = totalPrebuilds > 0 ? (cacheHits / totalPrebuilds) * 100 : 0;
      
      const avgDuration = events?.length 
        ? events.reduce((sum, e) => sum + ((e.meta as any)?.duration_ms || 0), 0) / events.length
        : 0;

      // Fetch recent reports with caching status
      const { data: reports } = await supabase
        .from("report")
        .select("slug, title, updated_at, file_status, detail_level")
        .order("updated_at", { ascending: false })
        .limit(20);

      // Fetch report costs
      const { data: costs } = await supabase
        .from("report_costs")
        .select("*")
        .eq("enabled", true);

      return {
        totalPrebuilds,
        cacheHits,
        cacheMisses: totalPrebuilds - cacheHits,
        cacheHitRate,
        avgDuration,
        recentEvents: events?.slice(0, 10) || [],
        recentReports: reports || [],
        costs: costs || []
      };
    },
    refetchInterval: 30000, // Refresh every 30s
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Report Cache Analytics"
          description="Phase 4: Monitor prebuild performance, cache effectiveness, and cost optimization"
          breadcrumbs={[
            { label: "Admin", href: "/home" },
            { label: "Report Cache" },
          ]}
        >
          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Cache Analytics"
        description="Phase 4: Monitor prebuild performance, cache effectiveness, and cost optimization"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Report Cache" },
        ]}
      >

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4 text-yellow-500" />
              Cache Hit Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {cacheStats?.cacheHitRate.toFixed(1)}%
            </div>
            <Progress value={cacheStats?.cacheHitRate} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {cacheStats?.cacheHits} hits / {cacheStats?.totalPrebuilds} total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              Avg Build Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(cacheStats?.avgDuration / 1000).toFixed(2)}s
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Average generation time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500" />
              Cache Hits
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {cacheStats?.cacheHits}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Reports served from cache
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              Cache Misses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {cacheStats?.cacheMisses}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Reports generated fresh
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Prebuild Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Recent Prebuild Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {cacheStats?.recentEvents.map((event: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  {(event.meta as any)?.cached ? (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  ) : (
                    <RefreshCw className="h-4 w-4 text-blue-500" />
                  )}
                  <div>
                    <p className="font-medium">{event.report_slug}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={(event.meta as any)?.cached ? "secondary" : "default"}>
                    {(event.meta as any)?.cached ? "Cached" : "Fresh"}
                  </Badge>
                  <span className="text-sm text-muted-foreground">
                    {(event.meta as any)?.duration_ms}ms
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cost Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Report Cost Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {cacheStats?.costs.map((cost: any) => (
              <div key={cost.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium capitalize">
                    {cost.report_type} - {cost.detail_level}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Base: {cost.base_credits} credits
                    {cost.rube_per_insight_credits > 0 && 
                      ` + ${cost.rube_per_insight_credits} per tool call`
                    }
                  </p>
                </div>
                <Badge variant={cost.enabled ? "default" : "secondary"}>
                  {cost.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cached Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Recently Updated Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {cacheStats?.recentReports.map((report: any) => (
              <div key={report.slug} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div>
                  <p className="font-medium">{report.slug}</p>
                  <p className="text-xs text-muted-foreground">
                    Updated {formatDistanceToNow(new Date(report.updated_at), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {report.detail_level && (
                    <Badge variant="outline" className="capitalize">
                      {report.detail_level}
                    </Badge>
                  )}
                  <Badge 
                    variant={report.file_status === "complete" ? "default" : "secondary"}
                  >
                    {report.file_status || "N/A"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      </DashboardPage>
    </DashboardLayout>
  );
}
