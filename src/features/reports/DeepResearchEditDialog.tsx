import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

interface DeepResearchEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string;
  currentTitle: string;
  currentMarkdown: string;
  onSuccess?: () => void;
}

export function DeepResearchEditDialog({
  open,
  onOpenChange,
  reportId,
  currentTitle,
  currentMarkdown,
  onSuccess,
}: DeepResearchEditDialogProps) {
  const [title, setTitle] = useState(currentTitle);
  const [markdown, setMarkdown] = useState(currentMarkdown);
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async () => {
      // Fetch current report data
      const { data: report, error: fetchError } = await supabase
        .from("research_reports")
        .select("output_data")
        .eq("id", reportId)
        .single();

      if (fetchError) throw fetchError;

      // Parse output_data as object
      const outputData = report.output_data as any;
      
      // Update with preserved structure
      const updatedOutputData = {
        ...outputData,
        markdown: markdown,
        // Also update output.content if it exists (for generated reports)
        ...(outputData?.output && {
          output: {
            ...outputData.output,
            content: markdown
          }
        })
      };

      const { error } = await supabase
        .from("research_reports")
        .update({
          title: title,
          output_data: updatedOutputData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Report updated successfully");
      queryClient.invalidateQueries({ queryKey: ["research-report", reportId] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update report");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Research Report</DialogTitle>
          <DialogDescription>
            Update the title and content of this research report.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Report title"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="markdown">Content (Markdown)</Label>
            <Textarea
              id="markdown"
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Report content in markdown format..."
              className="min-h-[400px] font-mono text-sm"
              required
            />
            <p className="text-xs text-muted-foreground">
              Use markdown syntax for formatting. Changes will be reflected immediately.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
