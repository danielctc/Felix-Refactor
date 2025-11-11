import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GenerateWizardDialog } from "@/features/custom-wizards/GenerateWizardDialog";
import { useCustomWizards, useUpdateCustomWizard, useDeleteCustomWizard } from "@/features/custom-wizards/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { MoreVertical, Eye, Trash2, CheckCircle, XCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const AdminCustomWizards = () => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const { data: wizards, isLoading } = useCustomWizards();
  const { mutate: updateWizard } = useUpdateCustomWizard();
  const { mutate: deleteWizard } = useDeleteCustomWizard();

  const handleTogglePublish = (id: string, isPublished: boolean) => {
    updateWizard({ id, updates: { is_published: !isPublished } });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this wizard?")) {
      deleteWizard(id);
    }
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Custom Wizards"
        description="Create and manage AI-generated custom wizard forms for specific technologies and practices"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Custom Wizards" },
        ]}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Wizards</CardTitle>
              <div className="flex items-center gap-2">
                <GenerateWizardDialog />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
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
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Practice/Technology</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {wizards.map((wizard) => (
                    <TableRow key={wizard.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(wizard.id)}
                          onCheckedChange={() => toggleSelection(wizard.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{wizard.name}</div>
                          {wizard.description && (
                            <div className="text-sm text-muted-foreground">
                              {wizard.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{wizard.wizard_type}</Badge>
                      </TableCell>
                      <TableCell>
                        {wizard.technology && (
                          <Badge variant="secondary">{wizard.technology}</Badge>
                        )}
                        {wizard.practice_area && (
                          <Badge variant="secondary">{wizard.practice_area}</Badge>
                        )}
                        {!wizard.technology && !wizard.practice_area && (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTogglePublish(wizard.id, wizard.is_published)}
                        >
                          {wizard.is_published ? (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                              Published
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 mr-2 text-muted-foreground" />
                              Draft
                            </>
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(wizard.created_at), {
                          addSuffix: true,
                        })}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Eye className="h-4 w-4 mr-2" />
                              Preview
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(wizard.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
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
          </CardContent>
        </Card>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminCustomWizards;
