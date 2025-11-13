import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { useQueueStatistics, useQueueEntries } from "@/features/admin/queue/hooks";
import { formatDistanceToNow } from "date-fns";
import { 
  Clock, 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Users,
  Activity,
  Timer,
  RefreshCw
} from "lucide-react";

export default function AdminQueueAnalytics() {
  const { isAdmin, isSuperadmin, loading } = useRequireAdmin();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  const { data: stats, isPending: statsLoading, refetch: refetchStats } = useQueueStatistics();
  const { data: entries, isPending: entriesLoading, refetch: refetchEntries } = useQueueEntries(statusFilter);

  if (loading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Loading..." description="Checking permissions...">
          <div className="flex items-center justify-center h-96">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (!isAdmin && !isSuperadmin) {
    return (
      <DashboardLayout>
        <DashboardPage title="Access Denied" description="You don't have permission to view this page">
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground">Only administrators can access queue analytics.</p>
            </CardContent>
          </Card>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  const maxConcurrent = 3;
  const capacityUsed = stats?.total_processing || 0;
  const capacityPercent = Math.round((capacityUsed / maxConcurrent) * 100);

  return (
    <DashboardLayout>
      <DashboardPage 
        title="Queue Analytics" 
        description="Monitor report generation queue performance and status"
        actions={
          <Button 
            onClick={() => {
              refetchStats();
              refetchEntries();
            }}
            variant="outline"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        }
      >
        <div className="space-y-6">
          {/* Statistics Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Queue</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">{stats?.total_queued || 0}</div>
                    <p className="text-xs text-muted-foreground">
                      Waiting to be processed
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Processing</CardTitle>
                <Loader2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.total_processing || 0} / {maxConcurrent}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {capacityPercent}% capacity used
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-green-600">
                      {stats?.total_completed_today || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Last 24 hours
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Failed Today</CardTitle>
                <XCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-red-600">
                      {stats?.total_failed_today || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Last 24 hours
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Processing Time</CardTitle>
                <Timer className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.avg_processing_time_seconds 
                        ? `${Math.round(stats.avg_processing_time_seconds / 60)}m ${Math.round(stats.avg_processing_time_seconds % 60)}s`
                        : 'N/A'
                      }
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Per report (last 24h)
                    </p>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Wait Time</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : (
                  <>
                    <div className="text-2xl font-bold">
                      {stats?.avg_wait_time_seconds 
                        ? `${Math.round(stats.avg_wait_time_seconds / 60)}m ${Math.round(stats.avg_wait_time_seconds % 60)}s`
                        : 'N/A'
                      }
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Time in queue (last 24h)
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Queue Entries Table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Queue Entries</CardTitle>
                  <CardDescription>
                    Real-time view of report generation queue
                  </CardDescription>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="queued">Queued</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {entriesLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : !entries || entries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No queue entries found
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Slug</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Processing Time</TableHead>
                      <TableHead>Retries</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-xs">
                          {entry.slug}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={
                              entry.status === 'completed' ? 'default' :
                              entry.status === 'processing' ? 'secondary' :
                              entry.status === 'failed' ? 'destructive' :
                              'outline'
                            }
                          >
                            {entry.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {entry.priority}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(entry.created_at), { addSuffix: true })}
                        </TableCell>
                        <TableCell className="text-xs">
                          {entry.processing_time_seconds 
                            ? `${Math.floor(entry.processing_time_seconds / 60)}m ${entry.processing_time_seconds % 60}s`
                            : '-'
                          }
                        </TableCell>
                        <TableCell>
                          {entry.retry_count > 0 && (
                            <Badge variant="secondary">
                              {entry.retry_count}
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
