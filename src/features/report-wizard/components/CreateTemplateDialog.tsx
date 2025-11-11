import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSaveReportTemplate } from "../hooks/useReportTemplates";
import { Plus } from "lucide-react";

const createTemplateSchema = z.object({
  name: z.string().min(1, "Template name is required").max(100),
  description: z.string().max(500).optional(),
  report_type: z.enum(["vendor", "practice", "technology", "comparison", "agile"]),
  practice_area: z.string().optional(),
  is_public: z.boolean().default(true),
  is_default: z.boolean().default(false),
  template_data: z.string().min(1, "Template data is required"),
});

type CreateTemplateFormValues = z.infer<typeof createTemplateSchema>;

export const CreateTemplateDialog = () => {
  const [open, setOpen] = useState(false);
  const { mutate: saveTemplate, isPending } = useSaveReportTemplate();

  const form = useForm<CreateTemplateFormValues>({
    resolver: zodResolver(createTemplateSchema),
    defaultValues: {
      name: "",
      description: "",
      report_type: "practice",
      practice_area: "",
      is_public: true,
      is_default: false,
      template_data: "{}",
    },
  });

  const onSubmit = (data: CreateTemplateFormValues) => {
    try {
      const parsedData = JSON.parse(data.template_data);
      saveTemplate(
        {
          name: data.name,
          description: data.description || null,
          report_type: data.report_type,
          practice_area: data.practice_area || null,
          is_public: data.is_public,
          is_default: data.is_default,
          template_data: parsedData,
        },
        {
          onSuccess: () => {
            setOpen(false);
            form.reset();
          },
        }
      );
    } catch (error) {
      form.setError("template_data", {
        message: "Invalid JSON format",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Template
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Template</DialogTitle>
          <DialogDescription>
            Create a template that users can load when building reports. Template data should be a JSON object with pre-filled form values.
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

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="report_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="vendor">Vendor</SelectItem>
                        <SelectItem value="practice">Practice</SelectItem>
                        <SelectItem value="technology">Technology</SelectItem>
                        <SelectItem value="comparison">Comparison</SelectItem>
                        <SelectItem value="agile">Agile</SelectItem>
                      </SelectContent>
                    </Select>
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
                      <Input {...field} placeholder="e.g., DevOps, CI/CD" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="template_data"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Template Data (JSON)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder='{"subject": "Example", "focusAreas": ["CI/CD", "Automation"]}'
                      rows={10}
                      className="font-mono text-sm"
                    />
                  </FormControl>
                  <FormDescription>
                    JSON object with form field names as keys and pre-filled values
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-3">
              <FormField
                control={form.control}
                name="is_public"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Public Template</FormLabel>
                      <FormDescription className="text-sm">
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
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Default Template</FormLabel>
                      <FormDescription className="text-sm">
                        Show this template first in the template selector
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Creating..." : "Create Template"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
