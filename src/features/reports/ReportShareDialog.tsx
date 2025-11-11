import { useState } from "react";
import { Copy, Check, Share2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { ReportRow } from "./hooks";

interface ReportShareDialogProps {
  report: ReportRow;
}

export function ReportShareDialog({ report }: ReportShareDialogProps) {
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const { toast } = useToast();

  const shareUrl = `${window.location.origin}/reports/${report.slug}`;
  const isPublic = !report.is_confidential;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Link copied",
        description: "Share link has been copied to clipboard",
      });
    } catch (err) {
      toast({
        title: "Copy failed",
        description: "Failed to copy link to clipboard",
        variant: "destructive",
      });
    }
  };

  const handleTogglePublic = async (checked: boolean) => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from("report")
        .update({ is_confidential: !checked })
        .eq("id", report.id);

      if (error) throw error;

      toast({
        title: checked ? "Report is now public" : "Report is now private",
        description: checked 
          ? "Anyone with the link can view this report" 
          : "Only you and admins can view this report",
      });
    } catch (err) {
      console.error("Failed to update report visibility:", err);
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Failed to update report visibility",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Share2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share Report</DialogTitle>
          <DialogDescription>
            Share this report with others via a link
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Public/Private Toggle */}
          <div className="flex items-center justify-between space-y-0 rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base">Public Access</Label>
              <p className="text-sm text-muted-foreground">
                {isPublic ? "Anyone with the link can view" : "Only you and admins can view"}
              </p>
            </div>
            <Switch
              checked={isPublic}
              onCheckedChange={handleTogglePublic}
              disabled={isUpdating}
            />
          </div>

          {/* Share Link */}
          <div className="space-y-2">
            <Label htmlFor="share-link">Share Link</Label>
            <div className="flex gap-2">
              <Input
                id="share-link"
                value={shareUrl}
                readOnly
                className="flex-1"
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-500" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {isPublic 
                ? "This link is public and can be shared with anyone"
                : "This link only works for you and admins"}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}