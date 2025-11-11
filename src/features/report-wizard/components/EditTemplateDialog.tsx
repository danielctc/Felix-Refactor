import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useUpdateReportTemplate } from "../hooks/useReportTemplates";

const editTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required").max(100),
  description: z.string().max(500).optional(),
  is_public: z.boolean().default(false),
  is_default: z.boolean().default(false),
  practice_area: z.string().optional(),
  template_data: z.any(),
});

type EditTemplateFormValues = z.infer<typeof editTemplateSchema>;

interface EditTemplateDialogProps {
  template: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditTemplateDialog = ({
  template,
  open,
  onOpenChange,
}: EditTemplateDialogProps) => {
  const { mutate: updateTemplate, isPending } = useUpdateReportTemplate();

  const form = useForm<EditTemplateFormValues>({
    resolver: zodResolver(editTemplateSchema),
    defaultValues: {
      name: template?.name || "",
      description: template?.description || "",
      is_public: template?.is_public || false,
      is_default: template?.is_default || false,
      practice_area: template?.practice_area || "",
      template_data: template?.template_data || {},
    },
  });

  useEffect(() => {
    if (template) {
      form.reset({
        name: template.name,
        description: template.description || "",
        is_public: template.is_public,
        is_default: template.is_default || false,
        practice_area: template.practice_area || "",
        template_data: template.template_data,
      });
    }
  }, [template, form]);

  const onSubmit = (data: EditTemplateFormValues) => {
    // Validate JSON if it's a string
    let templateData = data.template_data;
    if (typeof data.template_data === "string") {
      try {
        templateData = JSON.parse(data.template_data);
      } catch (error) {
        form.setError("template_data", {
          message: "Invalid JSON format",
        });
        return;
      }
    }

    updateTemplate(
      {
        id: template.id,
        updates: {
          name: data.name,
          description: data.description || null,
          is_public: data.is_public,
          is_default: data.is_default,
          practice_area: data.practice_area || null,
          template_data: templateData,
        },
      },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Template</DialogTitle>
          <DialogDescription>
            Update template metadata, settings, and template data (JSON).
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., DevOps Practice Assessment" />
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
                    <Textarea
                      {...field}
                      placeholder="Describe what this template is for..."
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="practice_area"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Practice Area (Optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., DevOps, CI/CD, Cloud" />
                  </FormControl>
                  <FormDescription>
                    Assign this template to a specific practice area
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="template_data"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template Data (JSON)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      value={typeof field.value === "string" ? field.value : JSON.stringify(field.value, null, 2)}
                      onChange={(e) => {
                        try {
                          const parsed = JSON.parse(e.target.value);
                          field.onChange(parsed);
                        } catch {
                          field.onChange(e.target.value);
                        }
                      }}
                      placeholder='{"subject": "Example", "focusAreas": ["CI/CD"]}'
                      rows={8}
                      className="font-mono text-sm"
                    />
                  </FormControl>
                  <FormDescription>
                    JSON object with form field names and pre-filled values
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_public"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Public Template</FormLabel>
                    <FormDescription>
                      Make this template available to all users
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_default"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Default Template</FormLabel>
                    <FormDescription>
                      Show this template first when users create reports in this category
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
