import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, AlertTriangle, Clock } from "lucide-react";
import { format } from "date-fns";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

interface EdgeFunctionError {
  id: string;
  function_name: string;
  error_message: string;
  error_stack: string | null;
  request_id: string;
  user_id: string | null;
  metadata: Record<string, any>;
  created_at: string;
}

type TimeRange = "1h" | "24h" | "7d" | "30d";

export default function AdminEdgeFunctionErrors() {
  const { loading } = useRequireAdmin();
  const [selectedFunction, setSelectedFunction] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<TimeRange>("24h");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedError, setSelectedError] = useState<EdgeFunctionError | null>(null);

  const timeRangeHours: Record<TimeRange, number> = {
    "1h": 1,
    "24h": 24,
    "7d": 168,
    "30d": 720
  };

  const { data: errors = [], isLoading } = useQuery({
    queryKey: ["edge-function-errors", timeRange, selectedFunction],
    queryFn: async () => {
      const hoursAgo = new Date(Date.now() - timeRangeHours[timeRange] * 60 * 60 * 1000);
      
      let query = supabase
        .from("edge_function_errors")
        .select("*")
        .gte("created_at", hoursAgo.toISOString())
        .order("created_at", { ascending: false })
        .limit(500);

      if (selectedFunction !== "all") {
        query = query.eq("function_name", selectedFunction);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as EdgeFunctionError[];
    },
  });

  const filteredErrors = errors.filter(error => 
    error.error_message?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    error.function_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    error.request_id?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get unique function names for filter
  const functionNames = Array.from(new Set(errors.map(e => e.function_name))).sort();

  // Calculate error counts by function
  const errorsByFunction = errors.reduce((acc, error) => {
    acc[error.function_name] = (acc[error.function_name] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const functionChartData = Object.entries(errorsByFunction)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Calculate error rate over time
  const errorRateData = errors.reduce((acc, error) => {
    const hour = format(new Date(error.created_at), "MMM dd HH:00");
    acc[hour] = (acc[hour] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const rateChartData = Object.entries(errorRateData)
    .map(([time, count]) => ({ time, count }))
    .slice(-24);

  const exportToCSV = () => {
    const csv = [
      ["Time", "Function", "Error", "Request ID", "User ID"].join(","),
      ...filteredErrors.map(e => [
        e.created_at,
        e.function_name,
        `"${e.error_message?.replace(/"/g, '""')}"`,
        e.request_id,
        e.user_id || ""
      ].join(","))
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `edge-function-errors-${format(new Date(), "yyyy-MM-dd-HH-mm")}.csv`;
    a.click();
  };

  if (loading || isLoading) {
    return <DashboardLayout><div className="p-8">Loading...</div></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      <div className="p-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Edge Function Errors</h1>
            <p className="text-muted-foreground mt-1">Monitor and debug backend function failures</p>
          </div>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Errors</CardTitle>
              <AlertTriangle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{filteredErrors.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Last {timeRange}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Affected Functions</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{functionNames.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Unique functions</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {errors.length > 0 ? (errors.length / timeRangeHours[timeRange]).toFixed(1) : "0"}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Errors per hour</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Errors by Function</CardTitle>
              <CardDescription>Top 10 functions with most errors</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={functionChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--destructive))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Error Rate Over Time</CardTitle>
              <CardDescription>Errors per hour</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={rateChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--destructive))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filter Errors</CardTitle>
          </CardHeader>
          <CardContent className="flex gap-4">
            <Select value={timeRange} onValueChange={(v: TimeRange) => setTimeRange(v)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1h">Last Hour</SelectItem>
                <SelectItem value="24h">Last 24 Hours</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedFunction} onValueChange={setSelectedFunction}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All Functions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Functions</SelectItem>
                {functionNames.map(name => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Search errors..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </CardContent>
        </Card>

        {/* Error List */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Errors ({filteredErrors.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredErrors.map((error) => (
                <div
                  key={error.id}
                  className="border rounded-lg p-4 hover:bg-accent cursor-pointer transition-colors"
                  onClick={() => setSelectedError(error)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">{error.function_name}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(error.created_at), "MMM dd, yyyy HH:mm:ss")}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ID: {error.request_id}
                        </span>
                      </div>
                      <p className="text-sm text-destructive font-mono">{error.error_message}</p>
                    </div>
                  </div>
                </div>
              ))}
              {filteredErrors.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  No errors found for the selected filters
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Error Detail Modal */}
        {selectedError && (
          <Card className="fixed inset-4 z-50 overflow-auto">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>Error Details</CardTitle>
                  <CardDescription className="mt-2">
                    <Badge variant="outline">{selectedError.function_name}</Badge>
                    <span className="ml-2 text-xs">
                      {format(new Date(selectedError.created_at), "MMM dd, yyyy HH:mm:ss")}
                    </span>
                  </CardDescription>
                </div>
                <Button variant="ghost" onClick={() => setSelectedError(null)}>×</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Error Message</h3>
                <pre className="bg-muted p-4 rounded text-sm overflow-x-auto">
                  {selectedError.error_message}
                </pre>
              </div>
              
              {selectedError.error_stack && (
                <div>
                  <h3 className="font-semibold mb-2">Stack Trace</h3>
                  <pre className="bg-muted p-4 rounded text-xs overflow-x-auto font-mono">
                    {selectedError.error_stack}
                  </pre>
                </div>
              )}
              
              <div>
                <h3 className="font-semibold mb-2">Metadata</h3>
                <pre className="bg-muted p-4 rounded text-xs overflow-x-auto">
                  {JSON.stringify(selectedError.metadata, null, 2)}
                </pre>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-semibold">Request ID:</span>
                  <p className="text-muted-foreground">{selectedError.request_id}</p>
                </div>
                <div>
                  <span className="font-semibold">User ID:</span>
                  <p className="text-muted-foreground">{selectedError.user_id || "N/A"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
