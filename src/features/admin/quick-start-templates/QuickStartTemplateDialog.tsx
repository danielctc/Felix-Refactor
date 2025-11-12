import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useCustomWizards } from "@/features/custom-wizards";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { QuickStartTemplate } from "./hooks";
import { useCreateTemplate, useUpdateTemplate } from "./hooks";

const templateSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  type_label: z.string().min(1, "Type label is required"),
  icon_name: z.string().min(1, "Icon name is required"),
  params: z.string().min(1, "Parameters are required"),
  wizard_id: z.string().nullable(),
  is_featured: z.boolean(),
  featured_order: z.coerce.number().nullable(),
  coming_soon: z.boolean(),
  is_active: z.boolean(),
});

type TemplateFormValues = z.infer<typeof templateSchema>;

interface QuickStartTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: QuickStartTemplate;
}

const commonIcons = [
  "Workflow", "Users", "Shield", "Cloud", "Building2", "Container",
  "Code", "Database", "GitBranch", "ShieldCheck", "Network", "Webhook",
  "Zap", "Settings", "FileText", "BarChart", "TrendingUp"
];

export function QuickStartTemplateDialog({
  open,
  onOpenChange,
  template,
}: QuickStartTemplateDialogProps) {
  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();
  const [paramsError, setParamsError] = useState<string>("");
  const { data: wizards } = useCustomWizards();

  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    defaultValues: template
      ? {
          title: template.title,
          description: template.description,
          type_label: template.type_label,
          icon_name: template.icon_name,
          params: JSON.stringify(template.params, null, 2),
          wizard_id: template.wizard_id || null,
          is_featured: template.is_featured,
          featured_order: template.featured_order,
          coming_soon: template.coming_soon,
          is_active: template.is_active,
        }
      : {
          title: "",
          description: "",
          type_label: "",
          icon_name: "Workflow",
          params: "{}",
          wizard_id: null,
          is_featured: false,
          featured_order: null,
          coming_soon: false,
          is_active: true,
        },
  });

  const onSubmit = async (values: TemplateFormValues) => {
    setParamsError("");
    
    let parsedParams;
    try {
      parsedParams = JSON.parse(values.params);
    } catch (e) {
      setParamsError("Invalid JSON format");
      return;
    }

    const templateData = {
      ...values,
      params: parsedParams,
      wizard_id: values.wizard_id || null,
    };

    if (template) {
      await updateTemplate.mutateAsync({ id: template.id, ...templateData });
    } else {
      await createTemplate.mutateAsync(templateData as any);
    }

    onOpenChange(false);
    form.reset();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {template ? "Edit Template" : "Create Template"}
          </DialogTitle>
          <DialogDescription>
            {template
              ? "Update the quick start template details"
              : "Add a new quick start template"}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type_label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type Label</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., Practice • Featured" />
                  </FormControl>
                  <FormDescription>
                    Format: Category • Status (e.g., "Practice • Featured")
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="icon_name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Icon</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an icon" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {commonIcons.map((icon) => (
                        <SelectItem key={icon} value={icon}>
                          {icon}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Lucide icon name</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="wizard_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Custom Wizard (Optional)</FormLabel>
                  <Select
                    onValueChange={(value) => {
                      field.onChange(value === "none" ? null : value);
                      // Auto-populate params with wizardId when wizard is selected
                      if (value !== "none") {
                        const currentParams = JSON.parse(form.getValues("params") || "{}");
                        form.setValue("params", JSON.stringify({ ...currentParams, wizardId: value }, null, 2));
                      }
                    }}
                    value={field.value || "none"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a wizard" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">No wizard (standard form)</SelectItem>
                      {wizards?.filter(w => w.is_published).map((wizard) => (
                        <SelectItem key={wizard.id} value={wizard.id}>
                          {wizard.name} ({wizard.wizard_type})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Link this template to a custom wizard form
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="params"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parameters (JSON)</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={6} className="font-mono text-sm" />
                  </FormControl>
                  <FormDescription>
                    Report configuration as JSON object. If wizard is selected, include wizardId.
                  </FormDescription>
                  {paramsError && (
                    <p className="text-sm text-destructive">{paramsError}</p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="is_featured"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Featured</FormLabel>
                      <FormDescription className="text-xs">
                        Show in featured section
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="coming_soon"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Coming Soon</FormLabel>
                      <FormDescription className="text-xs">
                        Mark as coming soon
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="featured_order"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Featured Order</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      {...field}
                      value={field.value ?? ""}
                      disabled={!form.watch("is_featured")}
                    />
                  </FormControl>
                  <FormDescription>
                    Lower numbers appear first (only for featured templates)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <FormDescription>
                      Show template to users
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTemplate.isPending || updateTemplate.isPending}
              >
                {template ? "Update" : "Create"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
