import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wand2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export function GenerateWizardDialog() {
  const [open, setOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [wizardType, setWizardType] = useState<"practice" | "technology" | "vendor">("practice");
  const [technology, setTechnology] = useState("");
  const [practiceArea, setPracticeArea] = useState("");
  const [focusAreas, setFocusAreas] = useState("");
  const queryClient = useQueryClient();

  const handleGenerate = async () => {
    if (!name || !description || !focusAreas) {
      toast.error("Please fill in all required fields");
      return;
    }

    setIsGenerating(true);

    try {
      const response = await supabase.functions.invoke("generate-wizard", {
        body: {
          name,
          description,
          wizardType,
          technology: technology || undefined,
          practiceArea: practiceArea || undefined,
          focusAreas,
        },
      });

      if (response.error) throw response.error;
      if (response.data?.error) throw new Error(response.data.error);

      toast.success("Wizard generated successfully!");
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      setOpen(false);
      resetForm();
    } catch (error: any) {
      console.error("Error generating wizard:", error);
      toast.error(error.message || "Failed to generate wizard");
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setName("");
    setDescription("");
    setTechnology("");
    setPracticeArea("");
    setFocusAreas("");
    setWizardType("practice");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Wand2 className="w-4 h-4 mr-2" />
          Generate Wizard
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Generate Custom Wizard with AI</DialogTitle>
          <DialogDescription>
            Describe what you want to build and AI will generate a custom wizard form for you
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Wizard Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e: any) => setName(e.currentTarget.value)}
              placeholder="e.g., Cloud Repatriation Planner"
            />
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e: any) => setDescription(e.currentTarget.value)}
              placeholder="Describe what this wizard should help users accomplish..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="focusAreas">Focus Areas *</Label>
            <Textarea
              id="focusAreas"
              value={focusAreas}
              onChange={(e: any) => setFocusAreas(e.currentTarget.value)}
              placeholder="e.g., Cost analysis, Timeline planning, Risk assessment, Resource requirements"
              rows={2}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Key aspects the wizard should focus on gathering information about
            </p>
          </div>

          <div>
            <Label htmlFor="type">Wizard Type</Label>
            <Select value={wizardType} onValueChange={(v: any) => setWizardType(v)}>
              <SelectTrigger id="type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="practice">Practice Report</SelectItem>
                <SelectItem value="technology">Technology Evaluation</SelectItem>
                <SelectItem value="vendor">Vendor Assessment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {wizardType === "technology" && (
            <div>
              <Label htmlFor="technology">Technology Name (Optional)</Label>
              <Input
                id="technology"
                value={technology}
                onChange={(e: any) => setTechnology(e.currentTarget.value)}
                placeholder="e.g., Kubernetes, PostgreSQL"
              />
            </div>
          )}

          {wizardType === "practice" && (
            <div>
              <Label htmlFor="practiceArea">Practice Area (Optional)</Label>
              <Input
                id="practiceArea"
                value={practiceArea}
                onChange={(e: any) => setPracticeArea(e.currentTarget.value)}
                placeholder="e.g., DevOps, Cloud Migration"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isGenerating}
            >
              Cancel
            </Button>
            <Button onClick={handleGenerate} disabled={isGenerating}>
              {isGenerating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Generate
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
