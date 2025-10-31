import { useMemo } from "react";
import { format, parseISO, subDays } from "date-fns";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { useAnalyticsEvents, type AnalyticsEventWithProfile } from "./hooks";

const resolveUserDisplay = (event: AnalyticsEventWithProfile) => {
  const profile = event.profile;
  if (!profile) {
    return null;
  }

  const name = [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();

  if (name.length > 0) {
    return {
      primary: name,
      secondary: profile.email ?? null,
    };
  }

  if (profile.email) {
    return {
      primary: profile.email,
      secondary: null,
    };
  }

  return null;
};

const CHART_CONFIG = {
  events: {
    label: "Events",
    color: "hsl(var(--primary))",
  },
};

export const AnalyticsDashboard = () => {
  const { data, isLoading, isError, error, refetch, isRefetching } = useAnalyticsEvents();

  const summary = useMemo(() => {
    const now = Date.now();
    let last24h = 0;
    let uniqueUsers = new Set<string>();

    data?.forEach((event) => {
      if (event.created_at) {
        const createdAt = new Date(event.created_at).getTime();
        if (!Number.isNaN(createdAt) && now - createdAt <= 1000 * 60 * 60 * 24) {
          last24h += 1;
        }
      }
      if (event.user_id) {
        uniqueUsers.add(event.user_id);
      }
    });

    return {
      total: data?.length ?? 0,
      last24h,
      uniqueUsers: uniqueUsers.size,
    };
  }, [data]);

  const timelineData = useMemo(() => {
    const buckets = new Map<string, number>();

    data?.forEach((event) => {
      if (!event.created_at) return;
      let key: string;
      try {
        key = format(parseISO(event.created_at), "yyyy-MM-dd");
      } catch {
        const fallback = new Date(event.created_at);
        key = Number.isNaN(fallback.getTime())
          ? "invalid"
          : format(fallback, "yyyy-MM-dd");
      }
      if (key === "invalid") return;
      buckets.set(key, (buckets.get(key) ?? 0) + 1);
    });

    return Array.from({ length: 14 }).map((_, index) => {
      const day = subDays(new Date(), 13 - index);
      const key = format(day, "yyyy-MM-dd");
      return {
        date: format(day, "MMM d"),
        events: buckets.get(key) ?? 0,
      };
    });
  }, [data]);

  const eventsByType = useMemo(() => {
    const counts = new Map<string, number>();

    data?.forEach((event) => {
      const key = event.event || "unknown";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([eventName, count]) => ({ eventName, count }));
  }, [data]);

  const topRoutes = useMemo(() => {
    const counts = new Map<string, number>();

    data?.forEach((event) => {
      if (!event.route) return;
      counts.set(event.route, (counts.get(event.route) ?? 0) + 1);
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([route, count]) => ({ route, count }));
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Analytics overview</h2>
          <p className="text-sm text-muted-foreground">
            Monitor recent activity across the platform using real-time tracking data.
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isRefetching}>
          <RefreshCw className={`mr-2 h-4 w-4 ${isRefetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Events ingested
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{summary.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              In the last 24h
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{summary.last24h}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Unique users tracked
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-semibold">{summary.uniqueUsers}</div>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="h-64 animate-pulse" />
        </Card>
      ) : isError ? (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Unable to load analytics</AlertTitle>
          <AlertDescription>{error?.message}</AlertDescription>
        </Alert>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Events over time</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <ChartContainer config={CHART_CONFIG} className="h-64 w-full">
                <BarChart data={timelineData}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="events" fill="var(--color-events)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top events</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Event</TableHead>
                    <TableHead className="text-right">Count</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventsByType.map((item) => (
                    <TableRow key={item.eventName}>
                      <TableCell>{item.eventName}</TableCell>
                      <TableCell className="text-right">{item.count}</TableCell>
                    </TableRow>
                  ))}
                  {eventsByType.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center text-sm text-muted-foreground">
                        No events recorded yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent events</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Report</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data ?? []).slice(0, 20).map((event) => (
                <TableRow key={event.id}>
                  <TableCell>{event.created_at ? format(new Date(event.created_at), "PPpp") : "—"}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{event.event}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{event.route ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      {(() => {
                        const display = resolveUserDisplay(event);

                        if (display) {
                          return (
                            <>
                              <span className="font-medium leading-tight">{display.primary}</span>
                              {display.secondary && (
                                <span className="text-xs text-muted-foreground">
                                  {display.secondary}
                                </span>
                              )}
                            </>
                          );
                        }

                        return (
                          <span className="font-mono text-xs text-muted-foreground">
                            {event.user_id}
                          </span>
                        );
                      })()}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{event.report_slug ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top routes</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead className="text-right">Events</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topRoutes.map((item) => (
                <TableRow key={item.route}>
                  <TableCell className="font-mono text-xs">{item.route}</TableCell>
                  <TableCell className="text-right">{item.count}</TableCell>
                </TableRow>
              ))}
              {topRoutes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={2} className="text-center text-sm text-muted-foreground">
                    No routing data yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
