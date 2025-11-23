import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, AlertCircle, Bell, ExternalLink } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function PremiumMonitorDetail() {
  const { monitorId } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: monitor, isLoading: monitorLoading } = useQuery({
    queryKey: ["topic-monitor", monitorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topic_monitors")
        .select("*")
        .eq("id", monitorId)
        .single();

      if (error) throw error;
      return data;
    },
  });

  const { data: updates, isLoading: updatesLoading } = useQuery({
    queryKey: ["monitor-updates", monitorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("monitor_updates")
        .select("*")
        .eq("monitor_id", monitorId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    // No auto-refresh - users manually check for updates to control costs
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (updateId: string) => {
      const { error } = await supabase
        .from("monitor_updates")
        .update({ is_read: true })
        .eq("id", updateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["monitor-updates", monitorId] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to mark as read",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (monitorLoading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Loading...">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (!monitor) {
    return (
      <DashboardLayout>
        <DashboardPage title="Error">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Monitor not found</AlertDescription>
          </Alert>
          <Link to="/premium/monitors" className="text-primary hover:underline mt-4 inline-block">
            ← Back to monitors
          </Link>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title={monitor.name}
        description={monitor.description || "Topic monitoring updates"}
        breadcrumbs={[
          { label: "Premium", href: "/premium" },
          { label: "Monitors", href: "/premium/monitors" },
          { label: monitor.name },
        ]}
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-primary" />
                  <CardTitle>Monitor Status</CardTitle>
                </div>
                <Badge variant={monitor.status === "active" ? "default" : "secondary"}>
                  {monitor.status}
                </Badge>
              </div>
              <CardDescription>
                Category: {monitor.category} • Last checked:{" "}
                {monitor.last_checked_at
                  ? new Date(monitor.last_checked_at).toLocaleString("en-GB")
                  : "Not yet checked"}
              </CardDescription>
            </CardHeader>
          </Card>

          <div>
            <h2 className="text-xl font-bold mb-4">
              Updates ({updates?.length || 0})
            </h2>

            {updatesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : !updates || updates.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">
                    No updates yet. The monitor will check for changes automatically.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {updates.map((update: any) => (
                  <Card
                    key={update.id}
                    className={!update.is_read ? "border-primary" : ""}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{update.title}</CardTitle>
                          {update.source_url && (
                            <a
                              href={update.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline flex items-center gap-1 mt-1"
                            >
                              View source
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {!update.is_read && (
                            <Badge variant="default">New</Badge>
                          )}
                          {update.relevance_score && (
                            <Badge variant="outline">
                              {Math.round(update.relevance_score * 100)}% relevant
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-3">
                        {update.summary}
                      </p>
                      {update.content && (() => {
                        // Check if content is JSON data and skip displaying it
                        try {
                          const parsed = typeof update.content === 'string' 
                            ? JSON.parse(update.content) 
                            : update.content;
                          
                          // If it has event_group_id or type: "event", it's structured data - don't display
                          if (parsed.event_group_id || parsed.type === "event") {
                            return null;
                          }
                        } catch (e) {
                          // Not JSON, display as normal
                        }
                        
                        return (
                          <div className="prose prose-sm max-w-none text-muted-foreground">
                            {update.content}
                          </div>
                        );
                      })()}
                      <div className="flex items-center justify-between mt-4">
                        <span className="text-xs text-muted-foreground">
                          {new Date(update.created_at).toLocaleString("en-GB")}
                        </span>
                        {!update.is_read && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => markAsReadMutation.mutate(update.id)}
                          >
                            Mark as read
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
