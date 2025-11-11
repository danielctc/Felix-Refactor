import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useReportTemplates } from "../hooks/useReportTemplates";
import { Skeleton } from "@/components/ui/skeleton";
import { FolderOpen, Globe, Lock, Search, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LoadTemplateDialogProps {
  reportType: string;
  onTemplateLoad: (templateData: any, templateName: string) => void;
  trigger?: React.ReactNode;
}

export const LoadTemplateDialog = ({
  reportType,
  onTemplateLoad,
  trigger,
}: LoadTemplateDialogProps) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: templates, isLoading } = useReportTemplates(reportType);

  // Sort templates: default first, then by practice area match, then alphabetically
  const sortedTemplates = templates
    ?.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      // Default templates first
      if (a.is_default && !b.is_default) return -1;
      if (!a.is_default && b.is_default) return 1;
      
      // Then by practice area (non-null first)
      if (a.practice_area && !b.practice_area) return -1;
      if (!a.practice_area && b.practice_area) return 1;
      
      // Finally alphabetically
      return a.name.localeCompare(b.name);
    });

  const handleLoadTemplate = (template: any) => {
    onTemplateLoad(template.template_data, template.name);
    setOpen(false);
  };

  const getTemplateLabel = (templateData: any) => {
    // Extract key identifying info from template data
    if (templateData.practiceArea) {
      return templateData.practiceArea;
    }
    if (templateData.technologyName) {
      return templateData.technologyName;
    }
    if (templateData.vendorName) {
      return templateData.vendorName;
    }
    return null;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" type="button">
            <FolderOpen className="mr-2 h-4 w-4" />
            Load Template
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Load Template</DialogTitle>
          <DialogDescription>
            Select a template to pre-fill your form. You can customize the values after loading.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <ScrollArea className="h-[400px] pr-4">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : !sortedTemplates?.length ? (
              <div className="text-center py-10 text-muted-foreground">
                {search
                  ? "No templates match your search"
                  : `No ${reportType} templates found. Create one by filling out a form and clicking "Save as Template".`}
              </div>
            ) : (
              <div className="space-y-3">
                {sortedTemplates.map((template) => {
                  const label = getTemplateLabel(template.template_data);
                  return (
                    <div
                      key={template.id}
                      className="border rounded-lg p-4 hover:border-primary transition-colors cursor-pointer"
                      onClick={() => handleLoadTemplate(template)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold truncate">{template.name}</h4>
                            {template.is_default && (
                              <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500 flex-shrink-0" />
                            )}
                            {template.is_public ? (
                              <Globe className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                            ) : (
                              <Lock className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                            )}
                          </div>
                          {(label || template.practice_area) && (
                            <div className="flex gap-1 mb-2">
                              {template.practice_area && (
                                <Badge variant="secondary" className="text-xs">
                                  {template.practice_area}
                                </Badge>
                              )}
                              {label && label !== template.practice_area && (
                                <Badge variant="outline" className="text-xs">
                                  {label}
                                </Badge>
                              )}
                            </div>
                          )}
                          {template.description && (
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {template.description}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-2">
                            Created {formatDistanceToNow(new Date(template.created_at), { addSuffix: true })}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" className="flex-shrink-0">
                          Load
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
};
