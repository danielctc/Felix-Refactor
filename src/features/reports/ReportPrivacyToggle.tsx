import { useState } from "react";
import { Globe, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useReportAudit } from "./useReportAudit";

interface ReportPrivacyToggleProps {
  reportId: string;
  reportSlug: string;
  isPublic: boolean;
  isOwner: boolean;
}

export function ReportPrivacyToggle({ 
  reportId, 
  reportSlug,
  isPublic, 
  isOwner 
}: ReportPrivacyToggleProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { logShared, logUnshared } = useReportAudit();

  const handleToggle = async (newValue: boolean) => {
    if (newValue && !isPublic) {
      // Show confirmation when sharing
      setShowConfirmDialog(true);
    } else {
      // Unshare immediately
      await updatePrivacy(newValue);
    }
  };

  const updatePrivacy = async (makePublic: boolean) => {
    setIsUpdating(true);
    
    const updateData = {
      is_public: makePublic,
      shared_at: makePublic ? new Date().toISOString() : null,
    };

    const { error } = await supabase
      .from("report")
      .update(updateData as any)
      .eq("id", reportId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update report privacy",
        variant: "destructive",
      });
    } else {
      // Log audit trail
      if (makePublic) {
        await logShared(reportId, reportSlug);
      } else {
        await logUnshared(reportId, reportSlug);
      }

      toast({
        title: makePublic ? "Report shared" : "Report made private",
        description: makePublic 
          ? "Anyone in Felix can now view this report"
          : "Only you can view this report now",
      });
      
      queryClient.invalidateQueries({ queryKey: ["reports"] });
    }

    setIsUpdating(false);
    setShowConfirmDialog(false);
  };

  if (!isOwner) {
    return null;
  }

  return (
    <>
      <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30">
        <div className="flex items-center gap-2 flex-1">
          {isPublic ? (
            <Globe className="h-4 w-4 text-primary" />
          ) : (
            <Lock className="h-4 w-4 text-muted-foreground" />
          )}
          <div className="flex-1">
            <Label htmlFor={`privacy-${reportId}`} className="text-sm font-medium">
              {isPublic ? "Public" : "Private"}
            </Label>
            <p className="text-xs text-muted-foreground">
              {isPublic 
                ? "Shared with Felix community" 
                : "Only visible to you"}
            </p>
          </div>
        </div>
        <Switch
          id={`privacy-${reportId}`}
          checked={isPublic}
          onCheckedChange={handleToggle}
          disabled={isUpdating}
        />
      </div>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share report with Felix community?</DialogTitle>
            <DialogDescription>
              Once shared, anyone in the Felix community can view this report.
              You can make it private again at any time.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Globe className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>The report will be visible to all authenticated Felix users</span>
            </div>
            <div className="flex items-start gap-2 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>You can revert to private at any time</span>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => updatePrivacy(true)}
              disabled={isUpdating}
            >
              {isUpdating ? "Sharing..." : "Share Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
