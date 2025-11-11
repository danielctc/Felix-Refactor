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
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

const generateSchema = z.object({
  name: z.string().min(1, "Template name is required").max(100),
  description: z.string().max(500).optional(),
  report_type: z.enum(["vendor", "practice", "technology", "comparison", "agile"]),
  subject: z.string().min(1, "Subject/technology is required"),
  focusAreas: z.string().min(1, "Focus areas are required"),
  targetAudience: z.string().min(1, "Target audience is required"),
  practice_area: z.string().optional(),
  additionalContext: z.string().optional(),
  is_public: z.boolean().default(true),
  is_default: z.boolean().default(false),
});

type GenerateFormValues = z.infer<typeof generateSchema>;

export const GenerateTemplateDialog = () => {
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<any>(null);
  const [editedJson, setEditedJson] = useState("");
  const { mutate: saveTemplate, isPending: isSaving } = useSaveReportTemplate();

  const form = useForm<GenerateFormValues>({
    resolver: zodResolver(generateSchema),
    defaultValues: {
      name: "",
      description: "",
      report_type: "practice",
      subject: "",
      focusAreas: "",
      targetAudience: "",
      practice_area: "",
      additionalContext: "",
      is_public: true,
      is_default: false,
    },
  });

  const handleGenerate = async (data: GenerateFormValues) => {
    setIsGenerating(true);
    try {
      const { data: result, error } = await supabase.functions.invoke("generate-template", {
        body: {
          reportType: data.report_type,
          subject: data.subject,
          focusAreas: data.focusAreas,
          targetAudience: data.targetAudience,
          additionalContext: data.additionalContext,
        },
      });

      if (error) throw error;
      if (!result?.templateData) throw new Error("No template data generated");

      setGeneratedData(result.templateData);
      setEditedJson(JSON.stringify(result.templateData, null, 2));
      toast.success("Template generated successfully! Review and save below.");
    } catch (error: any) {
      console.error("Generation error:", error);
      if (error.message?.includes("Rate limit")) {
        toast.error("Rate limit exceeded. Please try again in a moment.");
      } else if (error.message?.includes("credits")) {
        toast.error("AI credits exhausted. Please add credits to continue.");
      } else {
        toast.error("Failed to generate template. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    try {
      const parsedData = JSON.parse(editedJson);
      const formData = form.getValues();
      
      saveTemplate(
        {
          name: formData.name,
          description: formData.description || null,
          report_type: formData.report_type,
          practice_area: formData.practice_area || null,
          is_public: formData.is_public,
          is_default: formData.is_default,
          template_data: parsedData,
        },
        {
          onSuccess: () => {
            setOpen(false);
            setGeneratedData(null);
            form.reset();
            toast.success("Template saved successfully!");
          },
        }
      );
    } catch (error) {
      toast.error("Invalid JSON format. Please fix the template data.");
    }
  };

  const handleReset = () => {
    setGeneratedData(null);
    setEditedJson("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Sparkles className="h-4 w-4 mr-2" />
          Generate with AI
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {generatedData ? "Review Generated Template" : "Generate Template with AI"}
          </DialogTitle>
          <DialogDescription>
            {generatedData 
              ? "Review and edit the AI-generated template before saving. Ensure the JSON structure and values are correct."
              : "Describe the template you want to create and AI will generate comprehensive template data for you."}
          </DialogDescription>
        </DialogHeader>

        {!generatedData ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleGenerate)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Template Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., DevOps Maturity Assessment" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="report_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Report Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="practice">Practice</SelectItem>
                          <SelectItem value="technology">Technology</SelectItem>
                          <SelectItem value="vendor">Vendor</SelectItem>
                          <SelectItem value="comparison">Comparison</SelectItem>
                          <SelectItem value="agile">Agile</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject / Technology</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="e.g., Kubernetes, DevOps, Cloud Migration" />
                    </FormControl>
                    <FormDescription>
                      The main technology or practice this template is for
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="focusAreas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Focus Areas / Key Features</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="e.g., CI/CD pipelines, container orchestration, security scanning, monitoring"
                        rows={2}
                      />
                    </FormControl>
                    <FormDescription>
                      Comma-separated list of areas to focus on
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="targetAudience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Audience</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Engineering teams, CTOs" />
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
                        <Input {...field} placeholder="e.g., DevOps, Cloud" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Brief description of this template..."
                        rows={2}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="additionalContext"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Additional Context (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Any specific requirements or additional details..."
                        rows={3}
                      />
                    </FormControl>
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
                        <FormLabel>Public Template</FormLabel>
                        <FormDescription className="text-sm">
                          Make available to all users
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
                        <FormLabel>Default Template</FormLabel>
                        <FormDescription className="text-sm">
                          Show first in template selector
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
                <Button type="submit" disabled={isGenerating}>
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      Generate Template
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/50 p-4">
              <h4 className="text-sm font-medium mb-2">Generated Template Data</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Review the JSON structure and values. Edit if needed before saving.
              </p>
              <Textarea
                value={editedJson}
                onChange={(e) => setEditedJson(e.target.value)}
                className="font-mono text-sm min-h-[300px]"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleReset}>
                Start Over
              </Button>
              <Button onClick={handleSave} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
