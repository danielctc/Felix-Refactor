import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import {
  useAllReportTypes,
  useCreateReportType,
  useUpdateReportType,
  useDeleteReportType,
  type ReportType,
} from "@/features/report-types";
import { useToast } from "@/hooks/use-toast";

export function ReportTypesTable() {
  const { data: reportTypes, isLoading } = useAllReportTypes();
  const createMutation = useCreateReportType();
  const updateMutation = useUpdateReportType();
  const deleteMutation = useDeleteReportType();
  const { toast } = useToast();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<ReportType | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const handleCreate = async () => {
    try {
      await createMutation.mutateAsync(formData);
      toast({ title: "Report type created successfully" });
      setDialogOpen(false);
      setFormData({ name: "", description: "" });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create report type",
        variant: "destructive",
      });
    }
  };

  const handleUpdate = async () => {
    if (!editingType) return;
    try {
      await updateMutation.mutateAsync({ id: editingType.id, ...formData });
      toast({ title: "Report type updated successfully" });
      setDialogOpen(false);
      setEditingType(null);
      setFormData({ name: "", description: "" });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update report type",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this report type?")) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast({ title: "Report type deleted successfully" });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to delete report type",
        variant: "destructive",
      });
    }
  };

  const handleToggleActive = async (type: ReportType) => {
    try {
      await updateMutation.mutateAsync({ id: type.id, is_active: !type.is_active });
      toast({ 
        title: `Report type ${type.is_active ? "deactivated" : "activated"}` 
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update report type",
        variant: "destructive",
      });
    }
  };

  const openCreateDialog = () => {
    setEditingType(null);
    setFormData({ name: "", description: "" });
    setDialogOpen(true);
  };

  const openEditDialog = (type: ReportType) => {
    setEditingType(type);
    setFormData({ name: type.name, description: type.description || "" });
    setDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-semibold">Report Types</h2>
          <p className="text-sm text-muted-foreground">
            Manage available report types for the report builder
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add Report Type
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingType ? "Edit Report Type" : "Create Report Type"}
              </DialogTitle>
              <DialogDescription>
                {editingType
                  ? "Update the report type details"
                  : "Add a new report type for the builder"}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., vendor, technology"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this report type"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={editingType ? handleUpdate : handleCreate}
                disabled={!formData.name.trim() || createMutation.isPending || updateMutation.isPending}
              >
                {(createMutation.isPending || updateMutation.isPending) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {editingType ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reportTypes?.map((type) => (
            <TableRow key={type.id}>
              <TableCell className="font-medium">{type.name}</TableCell>
              <TableCell className="max-w-md">
                {type.description || <span className="text-muted-foreground italic">No description</span>}
              </TableCell>
              <TableCell>
                <Badge variant={type.is_active ? "default" : "secondary"}>
                  {type.is_active ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditDialog(type)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(type)}
                    disabled={updateMutation.isPending}
                  >
                    {type.is_active ? "Deactivate" : "Activate"}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(type.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {(!reportTypes || reportTypes.length === 0) && (
            <TableRow>
              <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                No report types found. Create your first one!
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
