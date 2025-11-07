import { useState } from "react";
import { format } from "date-fns";
import { Activity, Calendar, MapPin, Monitor } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { AdminUserActivityLog } from "./hooks";

interface UserActivityDialogProps {
  logs: AdminUserActivityLog[];
  userName: string;
  userEmail?: string | null;
}

const formatDateTime = (value: string | null) => {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return format(date, "PPpp");
};

const getEventBadgeVariant = (event: string) => {
  if (event.includes("error") || event.includes("failed")) return "destructive";
  if (event.includes("create") || event.includes("success")) return "default";
  if (event.includes("update") || event.includes("edit")) return "secondary";
  return "outline";
};

const getEventIcon = (event: string) => {
  if (event.includes("page_view") || event.includes("visit")) return <Monitor className="h-3 w-3" />;
  if (event.includes("location")) return <MapPin className="h-3 w-3" />;
  return <Activity className="h-3 w-3" />;
};

export const UserActivityDialog = ({ logs, userName, userEmail }: UserActivityDialogProps) => {
  const [open, setOpen] = useState(false);

  const eventsByDate = logs.reduce((acc, log) => {
    const date = log.createdAt ? format(new Date(log.createdAt), "PP") : "Unknown date";
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(log);
    return acc;
  }, {} as Record<string, AdminUserActivityLog[]>);

  const sortedDates = Object.keys(eventsByDate).sort((a, b) => {
    if (a === "Unknown date") return 1;
    if (b === "Unknown date") return -1;
    return new Date(b).getTime() - new Date(a).getTime();
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8">
          <Activity className="mr-2 h-4 w-4" />
          Activity
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>User Activity Log</DialogTitle>
          <DialogDescription>
            Recent events for <span className="font-medium">{userName}</span>
            {userEmail && <span className="text-xs"> ({userEmail})</span>}
          </DialogDescription>
        </DialogHeader>

        {logs.length > 0 ? (
          <ScrollArea className="h-[500px] pr-4">
            <div className="space-y-6">
              {sortedDates.map((date) => (
                <div key={date} className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {date}
                  </div>
                  <Separator />
                  <div className="space-y-2">
                    {eventsByDate[date].map((entry) => (
                      <div
                        key={entry.id}
                        className="group rounded-lg border bg-card p-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="mt-1 flex-shrink-0">
                              {getEventIcon(entry.event)}
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant={getEventBadgeVariant(entry.event)}>
                                  {entry.event}
                                </Badge>
                                {entry.route && (
                                  <code className="text-xs text-muted-foreground px-1.5 py-0.5 rounded bg-muted">
                                    {entry.route}
                                  </code>
                                )}
                              </div>
                              {entry.meta && Object.keys(entry.meta).length > 0 && (
                                <details className="text-xs">
                                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                                    View metadata
                                  </summary>
                                  <pre className="mt-2 overflow-x-auto rounded bg-muted p-2 text-xs">
                                    {JSON.stringify(entry.meta, null, 2)}
                                  </pre>
                                </details>
                              )}
                            </div>
                          </div>
                          <time className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">
                            {entry.createdAt
                              ? format(new Date(entry.createdAt), "p")
                              : "—"}
                          </time>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Activity className="h-12 w-12 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No activity recorded yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              User events will appear here once they interact with the platform
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
