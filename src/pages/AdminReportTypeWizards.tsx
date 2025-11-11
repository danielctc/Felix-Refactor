import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminReportTypeWizards() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    report_type: "",
    technology: "",
    practice_area: "",
    wizard_id: "",
    priority: 0,
    is_default: false,
  });

  const { data: assignments, isLoading } = useQuery({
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

  const { data: wizards } = useQuery({
    queryKey: ["customWizards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("custom_wizards")
        .select("id, name, slug, wizard_type")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const createAssignmentMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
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
      setOpen(false);
      setFormData({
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.report_type || !formData.wizard_id) {
      toast.error("Report type and wizard are required");
      return;
    }
    createAssignmentMutation.mutate(formData);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Type Wizards"
        description="Assign custom wizards to report types, technologies, and practice areas"
      >
        <div className="mb-4">
          <Dialog open={open} onOpenChange={setOpen}>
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
                  Connect a custom wizard to a specific report type. You can optionally specify technology or practice area for more targeted assignments.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="report_type">Report Type *</Label>
                    <Select
                      value={formData.report_type}
                      onValueChange={(value) => setFormData({ ...formData, report_type: value })}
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
                      value={formData.wizard_id}
                      onValueChange={(value) => setFormData({ ...formData, wizard_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select wizard" />
                      </SelectTrigger>
                      <SelectContent>
                        {wizards?.map((wizard) => (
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
                      value={formData.technology}
                      onChange={(e) => setFormData({ ...formData, technology: e.target.value })}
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
                      value={formData.practice_area}
                      onChange={(e) => setFormData({ ...formData, practice_area: e.target.value })}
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
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    />
                    <p className="text-sm text-muted-foreground">
                      Higher priority wizards are used first when multiple match
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="is_default"
                      checked={formData.is_default}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_default: checked as boolean })}
                    />
                    <Label htmlFor="is_default" className="font-normal cursor-pointer">
                      Use as default wizard for this report type
                    </Label>
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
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

        {isLoading ? (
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
                  <TableCell>{assignment.technology || "-"}</TableCell>
                  <TableCell>{assignment.practice_area || "-"}</TableCell>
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
      </DashboardPage>
    </DashboardLayout>
  );
}
