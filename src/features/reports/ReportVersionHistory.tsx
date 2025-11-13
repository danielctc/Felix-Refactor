import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { fetchReportVersions, restoreReportVersion } from "@/lib/reports";
import { format } from "date-fns";
import { History, RotateCcw, Clock, User } from "lucide-react";
import { toast } from "sonner";

interface ReportVersionHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
  reportSlug: string;
  onRestore?: () => void;
}

export function ReportVersionHistory({
  open,
  onOpenChange,
  reportId,
  reportSlug,
  onRestore,
}: ReportVersionHistoryProps) {
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const { data: versions, refetch } = useQuery({
    queryKey: ["report-versions", reportId],
    queryFn: () => fetchReportVersions(reportId),
    enabled: open && !!reportId,
  });

  const handleRestore = async (versionId: string, versionNumber: number) => {
    if (!confirm(`Are you sure you want to restore to version ${versionNumber}? This will create a new version with the current state before restoring.`)) {
      return;
    }

    setRestoringId(versionId);
    try {
      await restoreReportVersion(reportId, versionId);
      toast.success(`Restored to version ${versionNumber}`);
      refetch();
      onRestore?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error restoring version:", error);
      toast.error(error.message || "Failed to restore version");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Version History
          </DialogTitle>
          <DialogDescription>
            View and restore previous versions of this report. Each update automatically creates a version snapshot.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[500px] pr-4">
          {!versions || versions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No version history available</p>
              <p className="text-sm">Versions are created automatically when the report is updated</p>
            </div>
          ) : (
            <div className="space-y-3">
              {versions.map((version: any) => (
                <Card key={version.id} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono">
                            v{version.version_number}
                          </Badge>
                          {version.title && (
                            <span className="font-medium">{version.title}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {format(new Date(version.created_at), "MMM d, yyyy 'at' h:mm a")}
                          </div>
                          {version.report_type && (
                            <Badge variant="secondary" className="text-xs">
                              {version.report_type}
                            </Badge>
                          )}
                        </div>

                        {version.change_description && (
                          <p className="text-sm text-muted-foreground">
                            {version.change_description}
                          </p>
                        )}
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRestore(version.id, version.version_number)}
                        disabled={restoringId !== null}
                        className="ml-4"
                      >
                        {restoringId === version.id ? (
                          <>Restoring...</>
                        ) : (
                          <>
                            <RotateCcw className="h-4 w-4 mr-1" />
                            Restore
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
