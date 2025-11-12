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
import { useSaveCustomWizard } from "./hooks";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { WizardPreview } from "./WizardPreview";

const generateSchema = z.object({
  name: z.string().min(1, "Wizard name is required").max(100),
  description: z.string().optional(),
  wizard_type: z.enum(["practice", "technology", "vendor", "agile"]),
  practice_area: z.string().optional(),
  technology: z.string().optional(),
  focusAreas: z.string().min(1, "Focus areas are required"),
  wizardDescription: z.string().min(1, "Description is required"),
  is_published: z.boolean().default(false),
});

type GenerateFormValues = z.infer<typeof generateSchema>;

export const GenerateWizardDialog = () => {
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSchema, setGeneratedSchema] = useState<any>(null);
  const [systemPrompt, setSystemPrompt] = useState("");
  const [editedJson, setEditedJson] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const { mutate: saveWizard, isPending: isSaving } = useSaveCustomWizard();

  const form = useForm<GenerateFormValues>({
    resolver: zodResolver(generateSchema),
    defaultValues: {
      name: "",
      description: "",
      wizard_type: "practice",
      practice_area: "",
      technology: "",
      focusAreas: "",
      wizardDescription: "",
      is_published: false,
    },
  });

  const handleGenerate = async (data: GenerateFormValues) => {
    setIsGenerating(true);
    try {
      const { data: result, error } = await supabase.functions.invoke("generate-wizard", {
        body: {
          wizardType: data.wizard_type,
          technology: data.technology,
          practiceArea: data.practice_area,
          focusAreas: data.focusAreas,
          description: data.wizardDescription,
        },
      });

      if (error) throw error;
      if (!result?.formSchema) throw new Error("No wizard schema generated");

      setGeneratedSchema(result.formSchema);
      setSystemPrompt(result.systemPrompt || "");
      setEditedJson(JSON.stringify(result.formSchema, null, 2));
      toast.success("Wizard generated! Review and preview before saving.");
    } catch (error: any) {
      console.error("Generation error:", error);
      if (error.message?.includes("Rate limit")) {
        toast.error("Rate limit exceeded. Please try again later.");
      } else if (error.message?.includes("credits")) {
        toast.error("AI credits exhausted. Please add credits.");
      } else {
        toast.error("Failed to generate wizard. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = () => {
    try {
      const parsedSchema = JSON.parse(editedJson);
      const formData = form.getValues();
      
      const slug = `${formData.wizard_type}-${(formData.technology || formData.practice_area || formData.name)
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")}`;

      saveWizard(
        {
          name: formData.name,
          description: formData.description || null,
          slug,
          wizard_type: formData.wizard_type,
          practice_area: formData.practice_area || null,
          technology: formData.technology || null,
          form_schema: parsedSchema,
          system_prompt: systemPrompt,
          is_active: true,
          is_published: formData.is_published,
        },
        {
          onSuccess: () => {
            setOpen(false);
            setGeneratedSchema(null);
            form.reset();
            toast.success("Wizard created successfully!");
          },
        }
      );
    } catch (error) {
      toast.error("Invalid JSON format. Please fix the schema.");
    }
  };

  const handlePreview = () => {
    try {
      JSON.parse(editedJson);
      setShowPreview(true);
    } catch (error) {
      toast.error("Invalid JSON. Fix errors before previewing.");
    }
  };

  const handleReset = () => {
    setGeneratedSchema(null);
    setEditedJson("");
    setSystemPrompt("");
    setShowPreview(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button>
            <Sparkles className="h-4 w-4 mr-2" />
            Generate Wizard
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {generatedSchema ? "Review Generated Wizard" : "Generate Custom Wizard with AI"}
            </DialogTitle>
            <DialogDescription>
              {generatedSchema 
                ? "Review and edit the AI-generated wizard form schema. Preview to see how it looks before publishing."
                : "Describe the wizard you want to create and AI will generate a comprehensive form schema."}
            </DialogDescription>
          </DialogHeader>

          {!generatedSchema ? (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleGenerate)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wizard Name</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Kubernetes Assessment Wizard" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="wizard_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wizard Type</FormLabel>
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
                            <SelectItem value="agile">Agile</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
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

                  <FormField
                    control={form.control}
                    name="technology"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Technology (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Kubernetes, Docker" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="focusAreas"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Focus Areas</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="e.g., Container orchestration, scaling, security, monitoring"
                          rows={2}
                        />
                      </FormControl>
                      <FormDescription>
                        Key areas this wizard should gather information about
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="wizardDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Wizard Purpose</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Describe what this wizard should accomplish..."
                          rows={3}
                        />
                      </FormControl>
                      <FormDescription>
                        What information should this wizard collect and why?
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Admin Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Internal notes about this wizard..."
                          rows={2}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                        Generate Wizard
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border p-4 space-y-2">
                  <h4 className="text-sm font-medium">Form Schema (JSON)</h4>
                  <Textarea
                    value={editedJson}
                    onChange={(e) => setEditedJson(e.currentTarget.value)}
                    className="font-mono text-sm min-h-[400px]"
                  />
                </div>

                <div className="rounded-lg border p-4 space-y-2">
                  <h4 className="text-sm font-medium">System Prompt</h4>
                  <Textarea
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.currentTarget.value)}
                    className="text-sm min-h-[400px]"
                    placeholder="System prompt for AI report generation..."
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="is_published"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Publish Wizard</FormLabel>
                      <FormDescription className="text-sm">
                        Make this wizard available to users immediately
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={handleReset}>
                  Start Over
                </Button>
                <Button variant="secondary" onClick={handlePreview}>
                  Preview Wizard
                </Button>
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Wizard"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {showPreview && generatedSchema && (
        <WizardPreview
          schema={JSON.parse(editedJson)}
          name={form.getValues("name")}
          open={showPreview}
          onOpenChange={setShowPreview}
        />
      )}
    </>
  );
};
