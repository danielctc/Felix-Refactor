import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2, Download } from "lucide-react";
import { LayoutTemplate } from "./hooks";
import { formatDistanceToNow } from "date-fns";

interface LoadTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  templates: LayoutTemplate[];
  onApply: (templateId: string) => void;
  onDelete: (templateId: string) => void;
}

export function LoadTemplateDialog({
  open,
  onOpenChange,
  templates,
  onApply,
  onDelete,
}: LoadTemplateDialogProps) {
  const [confirmingApply, setConfirmingApply] = useState<{ id: string; name: string } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<{ id: string; name: string } | null>(null);

  const handleApplyConfirmed = () => {
    if (confirmingApply) {
      onApply(confirmingApply.id);
      onOpenChange(false);
      setConfirmingApply(null);
    }
  };

  const handleDeleteConfirmed = () => {
    if (confirmingDelete) {
      onDelete(confirmingDelete.id);
      setConfirmingDelete(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Load Layout Template</DialogTitle>
            <DialogDescription>
              Apply a saved layout configuration to this page. This will replace the current layout.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="h-[400px] pr-4">
            <div className="space-y-3">
              {templates.length === 0 ? (
                <Card className="border-dashed">
                  <CardHeader>
                    <CardTitle className="text-sm">No templates yet</CardTitle>
                    <CardDescription>
                      Save your current layout to create a template.
                    </CardDescription>
                  </CardHeader>
                </Card>
              ) : (
                templates.map((template) => {
                  const layoutData = template.layout_data as any[];
                  return (
                    <Card key={template.id} className="hover:border-primary/50 transition-colors">
                      <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <CardTitle className="text-base">{template.name}</CardTitle>
                            <CardDescription className="mt-1">
                              {template.description || "No description"}
                            </CardDescription>
                            <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
                              <span>{layoutData.length} components</span>
                              <span>
                                Created {formatDistanceToNow(new Date(template.created_at), { addSuffix: true })}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmingApply({ id: template.id, name: template.name })}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Apply
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setConfirmingDelete({ id: template.id, name: template.name })}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                    </Card>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmingApply} onOpenChange={() => setConfirmingApply(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace current layout?</AlertDialogTitle>
            <AlertDialogDescription>
              This will replace your current layout with this template. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApplyConfirmed}>Continue</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!confirmingDelete} onOpenChange={() => setConfirmingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{confirmingDelete?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirmed} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
