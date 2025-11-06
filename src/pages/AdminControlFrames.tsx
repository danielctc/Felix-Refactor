import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { seedDetailLevelTemplates, seedAgileRolloutTemplate } from "@/features/admin/control-frames/seed-templates";

interface ControlFrameTemplate {
  id: string;
  name: string;
  description: string | null;
  content: string;
  version: string;
  is_active: boolean;
  detail_level?: string | null;
  created_at: string;
  updated_at: string;
}

interface TemplateFormData {
  name: string;
  description: string;
  content: string;
  version: string;
}

function AdminControlFramesContent() {
  useRequireAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ControlFrameTemplate | null>(null);
  const [isSeedingTemplates, setIsSeedingTemplates] = useState(false);
  const [formData, setFormData] = useState<TemplateFormData>({
    name: "",
    description: "",
    content: "",
    version: "1.0",
  });
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Fetch templates
  const { data: templates, isLoading } = useQuery({
    queryKey: ["control-frame-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("control_frame_templates")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      return data as ControlFrameTemplate[];
    },
  });

  // Validate JSON content
  const validateJson = (content: string): boolean => {
    if (!content.trim()) {
      setJsonError("Content cannot be empty");
      return false;
    }
    try {
      JSON.parse(content);
      setJsonError(null);
      return true;
    } catch (e) {
      setJsonError(`Invalid JSON: ${e instanceof Error ? e.message : "Unknown error"}`);
      return false;
    }
  };

  // Create mutation
  const createMutation = useMutation({
    mutationFn: async (data: TemplateFormData) => {
      const { error } = await supabase.from("control_frame_templates").insert({
        name: data.name.trim(),
        description: data.description.trim() || null,
        content: data.content.trim(),
        version: data.version.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      setCreateDialogOpen(false);
      resetForm();
      toast({
        title: "Success",
        description: "Control frame template created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create template: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: TemplateFormData }) => {
      const { error } = await supabase
        .from("control_frame_templates")
        .update({
          name: data.name.trim(),
          description: data.description.trim() || null,
          content: data.content.trim(),
          version: data.version.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      setEditDialogOpen(false);
      setSelectedTemplate(null);
      resetForm();
      toast({
        title: "Success",
        description: "Control frame template updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update template: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("control_frame_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      setDeleteDialogOpen(false);
      setSelectedTemplate(null);
      toast({
        title: "Success",
        description: "Control frame template deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete template: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Toggle active mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from("control_frame_templates")
        .update({ is_active, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      toast({
        title: "Success",
        description: "Template status updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update status: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      content: "",
      version: "1.0",
    });
    setJsonError(null);
  };

  const handleCreate = () => {
    if (!validateJson(formData.content)) return;
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Name is required",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate(formData);
  };

  const handleEdit = (template: ControlFrameTemplate) => {
    setSelectedTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || "",
      content: template.content,
      version: template.version,
    });
    setEditDialogOpen(true);
  };

  const handleUpdate = () => {
    if (!selectedTemplate) return;
    if (!validateJson(formData.content)) return;
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Name is required",
        variant: "destructive",
      });
      return;
    }
    updateMutation.mutate({ id: selectedTemplate.id, data: formData });
  };

  const handleDelete = (template: ControlFrameTemplate) => {
    setSelectedTemplate(template);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!selectedTemplate) return;
    deleteMutation.mutate(selectedTemplate.id);
  };

  const handleToggleActive = (template: ControlFrameTemplate) => {
    toggleActiveMutation.mutate({
      id: template.id,
      is_active: !template.is_active,
    });
  };

  const handleSeedTemplates = async () => {
    setIsSeedingTemplates(true);
    try {
      const results = await seedDetailLevelTemplates();
      const successCount = results.filter(r => r.success).length;
      const errorCount = results.filter(r => !r.success).length;
      
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      
      toast({
        title: "Templates seeded",
        description: `${successCount} template(s) created successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to seed templates: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsSeedingTemplates(false);
    }
  };

  const handleSeedAgileTemplate = async () => {
    setIsSeedingTemplates(true);
    try {
      const result = await seedAgileRolloutTemplate();
      
      queryClient.invalidateQueries({ queryKey: ["control-frame-templates"] });
      
      toast({
        title: result.success ? "Agile template seeded" : "Error",
        description: result.success 
          ? "Agile rollout template created successfully" 
          : `Failed to seed template: ${result.error?.message}`,
        variant: result.success ? "default" : "destructive",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to seed agile template: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      });
    } finally {
      setIsSeedingTemplates(false);
    }
  };

  return (
    <DashboardPage
      title="Control Frame Templates"
      description="Manage control frame templates for report generation"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Control Frames" },
      ]}
      actions={
        <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={handleSeedTemplates}
          disabled={isSeedingTemplates}
        >
          {isSeedingTemplates ? "Creating..." : "Seed Detail Templates"}
        </Button>
        <Button
          variant="outline"
          onClick={handleSeedAgileTemplate}
          disabled={isSeedingTemplates}
        >
          {isSeedingTemplates ? "Creating..." : "Seed Agile Template"}
        </Button>
        <Button
          onClick={() => {
            resetForm();
            setCreateDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Create Template
        </Button>
        </div>
      }
    >

        <Card>
          <CardHeader>
            <CardTitle>Templates</CardTitle>
            <CardDescription>
              {templates?.length || 0} template{templates?.length !== 1 ? "s" : ""} configured
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading templates...</p>
            ) : !templates || templates.length === 0 ? (
              <p className="text-muted-foreground">No templates found. Create your first template to get started.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Detail Level</TableHead>
                    <TableHead>Version</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell className="font-medium">{template.name}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {template.description || <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        {(template as any).detail_level ? (
                          <Badge variant="secondary" className="capitalize">
                            {(template as any).detail_level}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{template.version}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={template.is_active}
                            onCheckedChange={() => handleToggleActive(template)}
                          />
                          <Badge variant={template.is_active ? "default" : "secondary"}>
                            {template.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {new Date(template.updated_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(template)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(template)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Create Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Control Frame Template</DialogTitle>
              <DialogDescription>
                Create a new control frame template for report generation
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="create-name">Name *</Label>
                <Input
                  id="create-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Default Template"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-version">Version *</Label>
                <Input
                  id="create-version"
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="1.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-description">Description</Label>
                <Textarea
                  id="create-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this template..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-content">Content (JSON) *</Label>
                <Textarea
                  id="create-content"
                  value={formData.content}
                  onChange={(e) => {
                    setFormData({ ...formData, content: e.target.value });
                    setJsonError(null);
                  }}
                  onBlur={() => validateJson(formData.content)}
                  placeholder='{"persona": "...", "subject": {...}, "guardrails": [...], "tools": [...]}'
                  rows={12}
                  className="font-mono text-sm"
                />
                {jsonError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{jsonError}</AlertDescription>
                  </Alert>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreate}
                disabled={createMutation.isPending || !formData.name.trim() || !formData.content.trim()}
              >
                {createMutation.isPending ? "Creating..." : "Create Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Control Frame Template</DialogTitle>
              <DialogDescription>
                Update the control frame template configuration
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Default Template"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-version">Version *</Label>
                <Input
                  id="edit-version"
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="1.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of this template..."
                  rows={2}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-content">Content (JSON) *</Label>
                <Textarea
                  id="edit-content"
                  value={formData.content}
                  onChange={(e) => {
                    setFormData({ ...formData, content: e.target.value });
                    setJsonError(null);
                  }}
                  onBlur={() => validateJson(formData.content)}
                  placeholder='{"persona": "...", "subject": {...}, "guardrails": [...], "tools": [...]}'
                  rows={12}
                  className="font-mono text-sm"
                />
                {jsonError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{jsonError}</AlertDescription>
                  </Alert>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleUpdate}
                disabled={updateMutation.isPending || !formData.name.trim() || !formData.content.trim()}
              >
                {updateMutation.isPending ? "Updating..." : "Update Template"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Control Frame Template</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{selectedTemplate?.name}"? This action cannot be
                undone and may affect report generation if this template is currently in use.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
    </DashboardPage>
  );
}

export default function AdminControlFrames() {
  return (
    <DashboardLayout>
      <AdminControlFramesContent />
    </DashboardLayout>
  );
}
