import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminReportTypeWizards() {
  const queryClient = useQueryClient();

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

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Type Wizards"
        description="Assign custom wizards to report types"
      >
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : (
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
              {assignments?.map((assignment: any) => (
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
        )}
      </DashboardPage>
    </DashboardLayout>
  );
}
