import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Clock, TrendingUp, Activity } from "lucide-react";

export default function AdminReportMonitoring() {
  const { data: errorStats } = useQuery({
    queryKey: ["error-stats"],
    queryFn: async () => {
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const { data, error } = await supabase
        .from("edge_function_errors")
        .select("*")
        .gte("created_at", last24h.toISOString());

      if (error) throw error;

      const byCategory = data?.reduce((acc: Record<string, number>, err) => {
        const metadata = err.metadata as Record<string, any> | null;
        const category = metadata?.category || 'UNKNOWN';
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {});

      const bySeverity = data?.reduce((acc: Record<string, number>, err) => {
        const metadata = err.metadata as Record<string, any> | null;
        const severity = metadata?.severity || 'unknown';
        acc[severity] = (acc[severity] || 0) + 1;
        return acc;
      }, {});

      return { total: data?.length || 0, byCategory, bySeverity, errors: data };
    },
    refetchInterval: 30000,
  });

  const { data: reportStats } = useQuery({
    queryKey: ["report-stats"],
    queryFn: async () => {
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const { data: reports } = await supabase
        .from("report")
        .select("status, created_at, updated_at")
        .gte("created_at", last24h.toISOString());

      const { data: progress } = await supabase
        .from("report_progress")
        .select("*")
        .gte("created_at", last24h.toISOString());

      const statusCounts = reports?.reduce((acc: Record<string, number>, r) => {
        acc[r.status] = (acc[r.status] || 0) + 1;
        return acc;
      }, {});

      const avgProcessingTime = reports
        ?.filter(r => r.status === 'published')
        ?.reduce((sum, r) => {
          const diff = new Date(r.updated_at).getTime() - new Date(r.created_at).getTime();
          return sum + diff;
        }, 0) / (reports?.filter(r => r.status === 'published').length || 1);

      const stuckReports = progress?.filter(p => {
        const age = Date.now() - new Date(p.created_at).getTime();
        return age > 15 * 60 * 1000 && p.progress < 100;
      }).length || 0;

      return {
        total: reports?.length || 0,
        statusCounts,
        avgProcessingTime: avgProcessingTime ? Math.round(avgProcessingTime / 1000 / 60) : 0,
        stuckReports,
        inProgress: progress?.filter(p => p.progress < 100).length || 0,
      };
    },
    refetchInterval: 30000,
  });

  const { data: performanceMetrics } = useQuery({
    queryKey: ["performance-metrics"],
    queryFn: async () => {
      const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      const { data } = await supabase
        .from("performance_logs")
        .select("*")
        .gte("created_at", last24h.toISOString())
        .order("created_at", { ascending: false })
        .limit(100);

      if (!data || data.length === 0) return null;

      type PerformanceLog = {
        total_duration_ms: number;
        created_at: string;
        function_name: string;
        request_id: string;
      };

      const logs = data as unknown as PerformanceLog[];

      const avgDuration = logs.reduce((sum, log) => sum + log.total_duration_ms, 0) / logs.length;
      const maxDuration = Math.max(...logs.map(log => log.total_duration_ms));
      const minDuration = Math.min(...logs.map(log => log.total_duration_ms));

      return {
        avgDuration: Math.round(avgDuration / 1000),
        maxDuration: Math.round(maxDuration / 1000),
        minDuration: Math.round(minDuration / 1000),
        count: logs.length,
        recent: logs.slice(0, 10),
      };
    },
    refetchInterval: 30000,
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Report Generation Monitoring</h1>
        <p className="text-muted-foreground">Real-time system health and performance metrics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reports (24h)</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              {reportStats?.inProgress || 0} in progress
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportStats?.avgProcessingTime || 0}m</div>
            <p className="text-xs text-muted-foreground">
              Last 24 hours
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Errors (24h)</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{errorStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              {errorStats?.bySeverity?.critical || 0} critical
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stuck Reports</CardTitle>
            <TrendingUp className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportStats?.stuckReports || 0}</div>
            <p className="text-xs text-muted-foreground">
              {reportStats?.stuckReports ? "Requires attention" : "All healthy"}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="errors" className="space-y-4">
        <TabsList>
          <TabsTrigger value="errors">Errors</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="errors" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Error Distribution</CardTitle>
              <CardDescription>Errors by category and severity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">By Category</h4>
                  <div className="flex flex-wrap gap-2">
                    {errorStats?.byCategory && Object.entries(errorStats.byCategory).map(([cat, count]) => (
                      <Badge key={cat} variant="outline">
                        {cat}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-medium mb-2">By Severity</h4>
                  <div className="flex flex-wrap gap-2">
                    {errorStats?.bySeverity && Object.entries(errorStats.bySeverity).map(([sev, count]) => (
                      <Badge 
                        key={sev} 
                        variant={sev === 'critical' ? 'destructive' : sev === 'high' ? 'default' : 'secondary'}
                      >
                        {sev}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Errors</CardTitle>
              <CardDescription>Last 10 errors</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {errorStats?.errors?.slice(0, 10).map((err: any) => (
                  <div key={err.id} className="p-3 border rounded-lg text-sm">
                    <div className="flex items-start justify-between mb-1">
                      <span className="font-medium">{err.function_name}</span>
                      <Badge variant={err.metadata?.severity === 'critical' ? 'destructive' : 'secondary'}>
                        {err.metadata?.category || 'UNKNOWN'}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground text-xs">{err.error_message}</p>
                    <p className="text-muted-foreground text-xs mt-1">
                      {new Date(err.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Execution times and bottlenecks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">Average Duration</p>
                  <p className="text-2xl font-bold">{performanceMetrics?.avgDuration || 0}s</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Max Duration</p>
                  <p className="text-2xl font-bold">{performanceMetrics?.maxDuration || 0}s</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Min Duration</p>
                  <p className="text-2xl font-bold">{performanceMetrics?.minDuration || 0}s</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Executions</CardTitle>
              <CardDescription>Latest performance logs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {performanceMetrics?.recent?.map((log: any) => (
                  <div key={log.request_id} className="p-3 border rounded-lg text-sm">
                    <div className="flex items-start justify-between mb-1">
                      <span className="font-medium">{log.function_name}</span>
                      <Badge variant="outline">{Math.round(log.total_duration_ms / 1000)}s</Badge>
                    </div>
                    <p className="text-muted-foreground text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Report Status Distribution</CardTitle>
              <CardDescription>Current state of reports</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {reportStats?.statusCounts && Object.entries(reportStats.statusCounts).map(([status, count]) => (
                  <Badge 
                    key={status} 
                    variant={status === 'failed' ? 'destructive' : status === 'published' ? 'default' : 'secondary'}
                  >
                    {status}: {count}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
