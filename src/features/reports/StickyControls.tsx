import { useState } from "react";
import { Pin, PinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { ReportRow } from "./hooks";
import { useStickyActions } from "./useStickyActions";

interface StickyControlsProps {
  report: ReportRow;
}

export const StickyControls = ({ report }: StickyControlsProps) => {
  const { toggleSticky, updateStickyOrder, isUpdating } = useStickyActions();
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState<string>(
    report.sticky_order?.toString() ?? "1"
  );

  const handleToggleSticky = () => {
    if (report.is_sticky) {
      // Unpin the report
      toggleSticky.mutate({
        reportId: report.id,
        isSticky: false,
        stickyOrder: null,
      });
    } else {
      // Open dialog to set sticky order
      setOpen(true);
    }
  };

  const handleSetSticky = () => {
    const orderNum = parseInt(order, 10);
    if (isNaN(orderNum) || orderNum < 1) {
      return;
    }

    toggleSticky.mutate({
      reportId: report.id,
      isSticky: true,
      stickyOrder: orderNum,
    });
    setOpen(false);
  };

  const handleUpdateOrder = () => {
    const orderNum = parseInt(order, 10);
    if (isNaN(orderNum) || orderNum < 1) {
      return;
    }

    updateStickyOrder.mutate({
      reportId: report.id,
      order: orderNum,
    });
    setOpen(false);
  };

  if (!report.is_sticky) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleSticky}
            disabled={isUpdating}
          >
            <Pin className="mr-2 h-4 w-4" />
            Pin
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pin Report</DialogTitle>
            <DialogDescription>
              Set the display order for this pinned report. Lower numbers appear first.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="sticky-order">Display Order</Label>
              <Input
                id="sticky-order"
                type="number"
                min="1"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                placeholder="e.g., 1"
              />
              <p className="text-sm text-muted-foreground">
                Reports with lower order numbers will appear first in the list
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSetSticky} disabled={isUpdating}>
              Pin Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant="secondary" className="flex items-center gap-1">
        <Pin className="h-3 w-3" />
        #{report.sticky_order}
      </Badge>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="sm" disabled={isUpdating}>
            Edit Order
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Pin Order</DialogTitle>
            <DialogDescription>
              Change the display order for this pinned report.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="update-order">Display Order</Label>
              <Input
                id="update-order"
                type="number"
                min="1"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateOrder} disabled={isUpdating}>
              Update Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleToggleSticky}
        disabled={isUpdating}
      >
        <PinOff className="mr-2 h-4 w-4" />
        Unpin
      </Button>
    </div>
  );
};
