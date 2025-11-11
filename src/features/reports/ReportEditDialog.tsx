import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { ReportContentEditor } from "./ReportContentEditor";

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
  const [content, setContent] = useState(currentContent);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Reset content when currentContent changes
  useEffect(() => {
    setContent(currentContent);
  }, [currentContent]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Update dashboard table - DO NOT CHANGE SLUG
      const { error: dashboardError } = await supabase
        .from('dashboard')
        .update({
          c1_response: content,
          updated_at: new Date().toISOString()
        })
        .eq('slug', reportId);

      if (dashboardError) {
        throw dashboardError;
      }

      // Also update report table if it exists - ONLY update title and content
      await supabase
        .from('report')
        .update({
          title,
          status,
          content: content,
          updated_at: new Date().toISOString()
        })
        .eq('slug', reportId);

      toast({
        title: "Report updated",
        description: "Report title and content updated. URL remains unchanged.",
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
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Edit Report</DialogTitle>
          <DialogDescription>
            Update report metadata, status, and content. Changes are saved immediately to the database.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="metadata" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="metadata">Metadata</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
          </TabsList>

          <TabsContent value="metadata" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="title">Report Title</Label>
              <Input
                id="title"
                value={title}
                onChange={(e: any) => setTitle(e.target.value)}
                placeholder="Enter report title"
              />
              <p className="text-xs text-muted-foreground">
                Note: Changing the title will NOT change the report URL. The URL slug remains permanent.
              </p>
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
                onChange={(e: any) => setNotes(e.target.value)}
                placeholder="Add any notes about this update..."
                rows={3}
              />
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-4">
            <div className="max-h-[60vh] overflow-y-auto pr-2">
              <ReportContentEditor
                content={content}
                onChange={setContent}
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex gap-2 justify-end pt-4 border-t">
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
      </DialogContent>
    </Dialog>
  );
}
