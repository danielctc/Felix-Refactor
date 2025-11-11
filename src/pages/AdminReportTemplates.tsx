import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useReportTemplates,
  useUpdateReportTemplate,
  useDeleteReportTemplate,
  useBulkDeleteTemplates,
  useSaveReportTemplate,
} from "@/features/report-wizard/hooks/useReportTemplates";
import { EditTemplateDialog } from "@/features/report-wizard/components/EditTemplateDialog";
import { CreateTemplateDialog } from "@/features/report-wizard/components/CreateTemplateDialog";
import { GenerateTemplateDialog } from "@/features/report-wizard/components/GenerateTemplateDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Download, Upload, MoreVertical, Pencil, Trash2, Globe, Lock, Star } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

const AdminReportTemplates = () => {
  const [filterType, setFilterType] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const { data: templates, isLoading } = useReportTemplates(
    filterType === "all" ? undefined : filterType
  );
  const { mutate: updateTemplate } = useUpdateReportTemplate();
  const { mutate: deleteTemplate } = useDeleteReportTemplate();
  const { mutate: bulkDelete } = useBulkDeleteTemplates();
  const { mutate: saveTemplate } = useSaveReportTemplate();

  const handleTogglePublic = (id: string, isPublic: boolean) => {
    updateTemplate({ id, updates: { is_public: !isPublic } });
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this template?")) {
      deleteTemplate(id);
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Delete ${selectedIds.size} template(s)?`)) {
      bulkDelete(Array.from(selectedIds), {
        onSuccess: () => setSelectedIds(new Set()),
      });
    }
  };

  const handleExport = (template: any) => {
    const exportData = {
      name: template.name,
      description: template.description,
      report_type: template.report_type,
      template_data: template.template_data,
      is_public: template.is_public,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.name.replace(/\s+/g, "-").toLowerCase()}-template.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Template exported");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        
        // Validate required fields
        if (!imported.name || !imported.report_type || !imported.template_data) {
          throw new Error("Missing required fields: name, report_type, and template_data");
        }

        // Save the imported template
        saveTemplate({
          name: imported.name,
          description: imported.description || null,
          report_type: imported.report_type,
          practice_area: imported.practice_area || null,
          is_public: imported.is_public ?? true,
          is_default: imported.is_default ?? false,
          template_data: imported.template_data,
        });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Invalid JSON file");
      }
    };
    reader.readAsText(file);
    e.target.value = ""; // Reset file input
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
        title="Report Templates"
        description="Create and manage templates for users. Fill in template data manually or use AI tools to generate meaningful content aligned to specific technologies."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Report Templates" },
        ]}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Templates</CardTitle>
              <div className="flex items-center gap-2">
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                    <SelectItem value="technology">Technology</SelectItem>
                    <SelectItem value="comparison">Comparison</SelectItem>
                    <SelectItem value="agile">Agile</SelectItem>
                  </SelectContent>
                </Select>
                <GenerateTemplateDialog />
                <CreateTemplateDialog />
                <Input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  id="import-template"
                />
                <Button variant="outline" size="sm" asChild>
                  <label htmlFor="import-template" className="cursor-pointer">
                    <Upload className="h-4 w-4 mr-2" />
                    Import JSON
                  </label>
                </Button>
                {selectedIds.size > 0 && (
                  <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                    Delete {selectedIds.size}
                  </Button>
                )}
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
            ) : !templates?.length ? (
              <div className="text-center py-10 text-muted-foreground">
                No templates found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Practice Area</TableHead>
                    <TableHead>Visibility</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {templates.map((template) => (
                    <TableRow key={template.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(template.id)}
                          onCheckedChange={() => toggleSelection(template.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{template.name}</span>
                            {template.is_default && (
                              <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            )}
                          </div>
                          {template.description && (
                            <div className="text-sm text-muted-foreground">
                              {template.description}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{template.report_type}</Badge>
                      </TableCell>
                      <TableCell>
                        {template.practice_area ? (
                          <Badge variant="secondary">{template.practice_area}</Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTogglePublic(template.id, template.is_public)}
                        >
                          {template.is_public ? (
                            <>
                              <Globe className="h-4 w-4 mr-2" />
                              Public
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4 mr-2" />
                              Private
                            </>
                          )}
                        </Button>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(template.created_at), {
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
                            <DropdownMenuItem onClick={() => setEditingTemplate(template)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleExport(template)}>
                              <Download className="h-4 w-4 mr-2" />
                              Export JSON
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDelete(template.id)}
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

        {editingTemplate && (
          <EditTemplateDialog
            template={editingTemplate}
            open={!!editingTemplate}
            onOpenChange={(open) => !open && setEditingTemplate(null)}
          />
        )}
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminReportTemplates;
