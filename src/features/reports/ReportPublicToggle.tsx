import { useState } from "react";
import { Globe, Lock } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

interface ReportPublicToggleProps {
  reportId: string;
  isPublic: boolean;
  onToggle?: () => void;
}

export function ReportPublicToggle({ reportId, isPublic, onToggle }: ReportPublicToggleProps) {
  const { isAdmin, loading } = useRequireAdmin({ redirectTo: null });
  const [showDialog, setShowDialog] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  if (loading || !isAdmin) {
    return null;
  }

  const handleToggle = async () => {
    if (!isPublic) {
      // Show confirmation when making public
      setShowDialog(true);
      return;
    }

    // Directly make private
    await updatePublicStatus(false);
  };

  const updatePublicStatus = async (newStatus: boolean) => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from("research_reports")
        .update({ is_public: newStatus })
        .eq("id", reportId);

      if (error) throw error;

      toast({
        title: newStatus ? "Report is now public" : "Report is now private",
        description: newStatus
          ? "Non-premium users can now view this report"
          : "Only premium users can view this report",
      });

      onToggle?.();
    } catch (error: any) {
      console.error("Failed to update public status:", error);
      toast({
        title: "Update failed",
        description: error.message || "Failed to update report visibility",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
      setShowDialog(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between rounded-lg border p-4 bg-muted/50">
        <div className="flex items-center gap-3">
          {isPublic ? (
            <Globe className="h-5 w-5 text-green-600" />
          ) : (
            <Lock className="h-5 w-5 text-muted-foreground" />
          )}
          <div className="space-y-0.5">
            <Label htmlFor="public-toggle" className="cursor-pointer">
              {isPublic ? "Public Report" : "Private Report"}
            </Label>
            <p className="text-sm text-muted-foreground">
              {isPublic
                ? "Visible to all authenticated users"
                : "Only premium users can view"}
            </p>
          </div>
        </div>
        <Switch
          id="public-toggle"
          checked={isPublic}
          onCheckedChange={handleToggle}
          disabled={isUpdating}
        />
      </div>

      <AlertDialog open={showDialog} onOpenChange={setShowDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Make Report Public?</AlertDialogTitle>
            <AlertDialogDescription>
              This report will be visible to all authenticated users, including those without
              premium access. This is a great way to showcase high-quality research and encourage
              premium upgrades.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => updatePublicStatus(true)}>
              Make Public
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
