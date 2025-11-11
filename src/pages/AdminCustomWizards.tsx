import { useState } from "react";
import { useCustomWizards, useUpdateCustomWizard, useDeleteCustomWizard } from "@/features/custom-wizards/hooks";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Trash2, Edit, Download, Upload } from "lucide-react";
import { GenerateWizardDialog, WizardPreview, EditWizardDialog, ImportWizardDialog, exportWizard } from "@/features/custom-wizards";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AdminCustomWizards() {
  const [selectedWizards, setSelectedWizards] = useState<Set<string>>(new Set());
  const [previewWizard, setPreviewWizard] = useState<any>(null);
  const [editWizard, setEditWizard] = useState<any>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const { data: wizards, isLoading } = useCustomWizards();
  const updateMutation = useUpdateCustomWizard();
  const deleteMutation = useDeleteCustomWizard();

  const handleTogglePublish = (id: string, isPublished: boolean) => {
    updateMutation.mutate({ id, updates: { is_published: !isPublished } });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this wizard?")) {
      deleteMutation.mutate(id);
    }
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedWizards);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedWizards(newSet);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Custom Wizards"
        description="Create and manage AI-generated custom wizard forms for specific technologies and practices"
        actions={
          <div className="flex gap-2">
            <Button onClick={() => setImportDialogOpen(true)} variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import Wizard
            </Button>
            <GenerateWizardDialog />
          </div>
        }
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : !wizards?.length ? (
          <div className="text-center py-10 text-muted-foreground">
            No custom wizards yet. Generate one to get started!
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Practice/Technology</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {wizards.map((wizard: any) => (
                <TableRow key={wizard.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{wizard.name}</div>
                      {wizard.description && (
                        <div className="text-sm text-muted-foreground line-clamp-1">
                          {wizard.description}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{wizard.wizard_type}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      {wizard.technology && (
                        <Badge variant="secondary">{wizard.technology}</Badge>
                      )}
                      {wizard.practice_area && (
                        <Badge variant="secondary">{wizard.practice_area}</Badge>
                      )}
                      {!wizard.technology && !wizard.practice_area && (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={wizard.is_published}
                        onCheckedChange={() => handleTogglePublish(wizard.id, wizard.is_published)}
                      />
                      <span className="text-sm">
                        {wizard.is_published ? "Published" : "Draft"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(wizard.created_at), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setEditWizard(wizard)}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setPreviewWizard(wizard)}>
                          <Eye className="w-4 h-4 mr-2" />
                          Preview
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => exportWizard(wizard)}>
                          <Download className="w-4 h-4 mr-2" />
                          Export
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleDelete(wizard.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {previewWizard && (
          <WizardPreview
            schema={previewWizard.form_schema}
            name={previewWizard.name}
            open={!!previewWizard}
            onOpenChange={(open) => !open && setPreviewWizard(null)}
          />
        )}

        {editWizard && (
          <EditWizardDialog
            wizard={editWizard}
            open={!!editWizard}
            onOpenChange={(open) => !open && setEditWizard(null)}
          />
        )}

        <ImportWizardDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
        />
      </DashboardPage>
    </DashboardLayout>
  );
}
