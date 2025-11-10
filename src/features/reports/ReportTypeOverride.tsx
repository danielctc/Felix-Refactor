import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";

interface ReportTypeOverrideProps {
  reportSlug: string;
  currentDisplayType: string | null;
  currentReportType: string;
  onUpdate: () => void;
}

const REPORT_TYPES = [
  { value: 'comparison', label: 'Comparison' },
  { value: 'practice', label: 'Practice' },
  { value: 'technology', label: 'Technology' },
  { value: 'vendor', label: 'Vendor' },
  { value: 'other', label: 'Other' },
];

export const ReportTypeOverride = ({
  reportSlug,
  currentDisplayType,
  currentReportType,
  onUpdate,
}: ReportTypeOverrideProps) => {
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState(currentDisplayType || currentReportType);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSave = async () => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from("report")
        .update({ 
          display_type: selectedType === currentReportType ? null : selectedType 
        })
        .eq("slug", reportSlug);

      if (error) throw error;

      toast({
        title: "Report type updated",
        description: `Type changed to ${REPORT_TYPES.find(t => t.value === selectedType)?.label}`,
      });

      setOpen(false);
      onUpdate();
    } catch (error) {
      toast({
        title: "Failed to update report type",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReset = async () => {
    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from("report")
        .update({ display_type: null })
        .eq("slug", reportSlug);

      if (error) throw error;

      toast({
        title: "Report type reset",
        description: "Using auto-detected type",
      });

      setOpen(false);
      onUpdate();
    } catch (error) {
      toast({
        title: "Failed to reset report type",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" className="h-6 w-6">
          <Pencil className="h-3 w-3" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Override Report Type</DialogTitle>
          <DialogDescription>
            Change how this report is categorized and displayed.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Auto-detected Type</Label>
            <div className="text-sm text-muted-foreground capitalize">
              {REPORT_TYPES.find(t => t.value === currentReportType)?.label || currentReportType}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Display Type</Label>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REPORT_TYPES.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {currentDisplayType && (
            <div className="text-xs text-muted-foreground">
              This report has a custom type override.
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {currentDisplayType && (
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={isUpdating}
            >
              Reset to Auto
            </Button>
          )}
          <Button onClick={handleSave} disabled={isUpdating}>
            {isUpdating ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
