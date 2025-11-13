import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCustomWizards, useUpdateCustomWizard, useDeleteCustomWizard, importBuiltInWizards, checkBuiltInWizardsStatus } from "@/features/custom-wizards";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Trash2, Edit, Download, Upload, FileInput, AlertCircle, Plus, Sparkles } from "lucide-react";
import { GenerateWizardDialog, WizardPreview, EditWizardDialog, ImportWizardDialog, exportWizard } from "@/features/custom-wizards";
import { format } from "date-fns";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function AdminCustomWizards() {
  const queryClient = useQueryClient();
  const [selectedWizards, setSelectedWizards] = useState<Set<string>>(new Set());
  const [previewWizard, setPreviewWizard] = useState<any>(null);
  const [editWizard, setEditWizard] = useState<any>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [builtInStatus, setBuiltInStatus] = useState<any>(null);
  const [isImporting, setIsImporting] = useState(false);
  const { data: wizards, isLoading } = useCustomWizards();
  const updateMutation = useUpdateCustomWizard();
  const deleteMutation = useDeleteCustomWizard();

  const [assignmentForm, setAssignmentForm] = useState({
    report_type: "",
    technology: "",
    practice_area: "",
    wizard_id: "",
    priority: 0,
    is_default: false,
  });

  const { data: assignments, isLoading: assignmentsLoading } = useQuery({
    queryKey: ["reportTypeWizards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_type_wizards")
        .select(`
          *,
          wizard:custom_wizards(name, slug)
        `)
        .order("priority", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createAssignmentMutation = useMutation({
    mutationFn: async (data: typeof assignmentForm) => {
      const { error } = await supabase
        .from("report_type_wizards")
        .insert({
          report_type: data.report_type,
          technology: data.technology || null,
          practice_area: data.practice_area || null,
          wizard_id: data.wizard_id,
          priority: data.priority,
          is_default: data.is_default,
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reportTypeWizards"] });
      toast.success("Wizard assignment created");
      setAssignmentDialogOpen(false);
      setAssignmentForm({
        report_type: "",
        technology: "",
        practice_area: "",
        wizard_id: "",
        priority: 0,
        is_default: false,
      });
    },
  });

  const deleteAssignmentMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("report_type_wizards")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reportTypeWizards"] });
      toast.success("Assignment deleted");
    },
  });

  useEffect(() => {
    checkBuiltInWizardsStatus().then(setBuiltInStatus);
  }, [wizards]);

  const handleImportBuiltIn = async () => {
    setIsImporting(true);
    const result = await importBuiltInWizards();
    setIsImporting(false);
    
    if (result.success) {
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      checkBuiltInWizardsStatus().then(setBuiltInStatus);
    }
  };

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

  const handleAssignmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentForm.report_type || !assignmentForm.wizard_id) {
      toast.error("Report type and wizard are required");
      return;
    }
    createAssignmentMutation.mutate(assignmentForm);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Wizard Management"
        description="Create and manage custom wizards and their assignments to report types"
        actions={
          <div className="flex gap-2">
            {builtInStatus && !builtInStatus.allImported && (
              <Button 
                onClick={handleImportBuiltIn} 
                variant="outline"
                disabled={isImporting}
              >
                <FileInput className="w-4 h-4 mr-2" />
                {isImporting ? "Importing..." : `Import Built-in Wizards (${builtInStatus.missing})`}
              </Button>
            )}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button onClick={() => setImportDialogOpen(true)}>
                    <Upload className="w-4 h-4 mr-2" />
                    Import Wizard
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Import wizard JSON from ChatGPT or other AI tools</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <GenerateWizardDialog />
          </div>
        }
      >
        {builtInStatus && !builtInStatus.allImported && (
          <Alert className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {builtInStatus.missing} built-in wizard{builtInStatus.missing > 1 ? 's are' : ' is'} available to import. 
              These include Practice Reports, Technology Evaluations, Vendor Assessments, and Agile Adoption wizards.
            </AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="wizards" className="w-full">
          <TabsList>
            <TabsTrigger value="wizards">Wizards</TabsTrigger>
            <TabsTrigger value="assignments">Report Type Assignments</TabsTrigger>
          </TabsList>

          <TabsContent value="wizards" className="mt-6">

            {isLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : !wizards?.length ? (
              <div className="text-center py-12 space-y-4">
                <Sparkles className="w-12 h-12 mx-auto text-muted-foreground/50" />
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">No custom wizards yet</h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    Get started by generating a wizard with AI or importing one from ChatGPT.
                  </p>
                </div>
                <div className="flex gap-3 justify-center pt-2">
                  <Button onClick={() => setImportDialogOpen(true)} variant="outline">
                    <Upload className="w-4 h-4 mr-2" />
                    Import from ChatGPT
                  </Button>
                  <GenerateWizardDialog />
                </div>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Practice/Technology</TableHead>
                    <TableHead>Featured</TableHead>
                    <TableHead>Usage</TableHead>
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
                        {wizard.is_featured ? (
                          <Badge variant="default" className="gap-1">
                            ⭐ {wizard.featured_order !== null ? `#${wizard.featured_order}` : "Featured"}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{wizard.usage_count || 0} uses</div>
                          {wizard.last_used_at && (
                            <div className="text-muted-foreground text-xs">
                              {format(new Date(wizard.last_used_at), "MMM d")}
                            </div>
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
          </TabsContent>

          <TabsContent value="assignments" className="mt-6">
            <div className="mb-4">
              <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Assignment
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Assign Wizard to Report Type</DialogTitle>
                    <DialogDescription>
                      Connect a custom wizard to a specific report type. Optionally specify technology or practice area for targeted assignments.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAssignmentSubmit}>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="report_type">Report Type *</Label>
                        <Select
                          value={assignmentForm.report_type}
                          onValueChange={(value) => setAssignmentForm({ ...assignmentForm, report_type: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select report type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="practice">Practice Report</SelectItem>
                            <SelectItem value="technology">Technology Evaluation</SelectItem>
                            <SelectItem value="vendor">Vendor Assessment</SelectItem>
                            <SelectItem value="comparison">Comparison Report</SelectItem>
                            <SelectItem value="agile">Agile Adoption</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="wizard_id">Wizard *</Label>
                        <Select
                          value={assignmentForm.wizard_id}
                          onValueChange={(value) => setAssignmentForm({ ...assignmentForm, wizard_id: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select wizard" />
                          </SelectTrigger>
                          <SelectContent>
                            {wizards?.map((wizard: any) => (
                              <SelectItem key={wizard.id} value={wizard.id}>
                                {wizard.name} ({wizard.wizard_type})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="technology">Technology (Optional)</Label>
                        <Input
                          id="technology"
                          placeholder="e.g., React, Kubernetes"
                          value={assignmentForm.technology}
                          onChange={(e) => setAssignmentForm({ ...assignmentForm, technology: e.target.value })}
                        />
                        <p className="text-sm text-muted-foreground">
                          Specify to only use this wizard for this specific technology
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="practice_area">Practice Area (Optional)</Label>
                        <Input
                          id="practice_area"
                          placeholder="e.g., DevOps, Security"
                          value={assignmentForm.practice_area}
                          onChange={(e) => setAssignmentForm({ ...assignmentForm, practice_area: e.target.value })}
                        />
                        <p className="text-sm text-muted-foreground">
                          Specify to only use this wizard for this specific practice area
                        </p>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="priority">Priority</Label>
                        <Input
                          id="priority"
                          type="number"
                          value={assignmentForm.priority}
                          onChange={(e) => setAssignmentForm({ ...assignmentForm, priority: parseInt(e.target.value) })}
                        />
                        <p className="text-sm text-muted-foreground">
                          Higher priority wizards are used first when multiple match
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="is_default"
                          checked={assignmentForm.is_default}
                          onCheckedChange={(checked) => setAssignmentForm({ ...assignmentForm, is_default: checked as boolean })}
                        />
                        <Label htmlFor="is_default" className="font-normal cursor-pointer">
                          Use as default wizard for this report type
                        </Label>
                      </div>
                    </div>

                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setAssignmentDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createAssignmentMutation.isPending}>
                        {createAssignmentMutation.isPending ? "Creating..." : "Create Assignment"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {assignmentsLoading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            ) : assignments && assignments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Report Type</TableHead>
                    <TableHead>Technology</TableHead>
                    <TableHead>Practice Area</TableHead>
                    <TableHead>Wizard</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Default</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignments.map((assignment: any) => (
                    <TableRow key={assignment.id}>
                      <TableCell>
                        <Badge variant="outline">{assignment.report_type}</Badge>
                      </TableCell>
                      <TableCell>{assignment.technology || "—"}</TableCell>
                      <TableCell>{assignment.practice_area || "—"}</TableCell>
                      <TableCell>
                        {assignment.wizard ? (
                          <span className="font-medium">{assignment.wizard.name}</span>
                        ) : (
                          <span className="text-muted-foreground">No wizard</span>
                        )}
                      </TableCell>
                      <TableCell>{assignment.priority}</TableCell>
                      <TableCell>
                        {assignment.is_default && (
                          <Badge variant="default">Default</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteAssignmentMutation.mutate(assignment.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
                <p className="text-lg mb-2">No wizard assignments yet</p>
                <p className="text-sm">Create your first assignment to connect wizards to report types</p>
              </div>
            )}
          </TabsContent>
        </Tabs>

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
