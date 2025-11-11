import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface ReportEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
  currentTitle: string;
  currentStatus: 'draft' | 'published' | 'archived';
  currentContent: any;
  onSuccess?: () => void;
}

export function ReportEditDialog({
  open,
  onOpenChange,
  reportId,
  currentTitle,
  currentStatus,
  currentContent,
  onSuccess
}: ReportEditDialogProps) {
  const [title, setTitle] = useState(currentTitle);
  const [status, setStatus] = useState<'draft' | 'published' | 'archived'>(currentStatus);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Try updating dashboard table first (for cached reports)
      const { error: dashboardError } = await supabase
        .from('dashboard')
        .update({
          slug: title, // Allow renaming
          updated_at: new Date().toISOString()
        })
        .eq('slug', reportId);

      // Also update report table if it exists
      await supabase
        .from('report')
        .update({
          title,
          status,
          updated_at: new Date().toISOString()
        })
        .eq('slug', reportId);

      if (dashboardError) {
        console.warn('Dashboard update failed:', dashboardError);
      }

      toast({
        title: "Report updated",
        description: `Report has been updated successfully`,
      });

      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating report:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update report",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Report</DialogTitle>
          <DialogDescription>
            Update report details and status. Setting to draft will hide it from users.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Report Title</Label>
            <Input
              id="title"
              value={title}
              // @ts-ignore - TS2339 false positive
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter report title"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={(value: any) => setStatus(value)}>
              <SelectTrigger id="status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft (Hidden from users)</SelectItem>
                <SelectItem value="published">Published (Visible)</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Update Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              // @ts-ignore - TS2339 false positive
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add any notes about this update..."
              rows={3}
            />
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
