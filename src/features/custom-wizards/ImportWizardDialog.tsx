import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";

interface ImportWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportWizardDialog({ open, onOpenChange }: ImportWizardDialogProps) {
  const [jsonContent, setJsonContent] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const queryClient = useQueryClient();

  const handleImport = async () => {
    if (!jsonContent.trim()) {
      toast.error("Please paste JSON content");
      return;
    }

    setIsImporting(true);

    try {
      const wizardData = JSON.parse(jsonContent);

      const { error } = await supabase.from("custom_wizards").insert({
        name: wizardData.name,
        slug: wizardData.slug,
        description: wizardData.description,
        wizard_type: wizardData.wizard_type,
        practice_area: wizardData.practice_area || null,
        technology: wizardData.technology || null,
        form_schema: wizardData.form_schema,
        system_prompt: wizardData.system_prompt || null,
        is_active: wizardData.is_active ?? true,
        is_published: wizardData.is_published ?? false,
      });

      if (error) throw error;

      toast.success("Wizard imported successfully!");
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      setJsonContent("");
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error importing wizard:", error);
      if (error instanceof SyntaxError) {
        toast.error("Invalid JSON format");
      } else {
        toast.error(error.message || "Failed to import wizard");
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileUpload = (e: any) => {
    const files = e.currentTarget.files;
    const file = files?.[0];
    if (!file) return;

    const reader = new (globalThis as any).FileReader();
    reader.onload = (event: any) => {
      const content = event.target?.result as string;
      setJsonContent(content);
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Wizard from JSON</DialogTitle>
          <DialogDescription>
            Upload a JSON file or paste the wizard configuration
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="file-upload">Upload JSON File</Label>
            <input
              id="file-upload"
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
            />
          </div>

          <div>
            <Label htmlFor="json-content">Or Paste JSON Content</Label>
            <Textarea
              id="json-content"
              value={jsonContent}
              onChange={(e: any) => setJsonContent(e.currentTarget.value)}
              placeholder="Paste wizard JSON here..."
              rows={12}
              className="font-mono text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isImporting}
            >
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={isImporting}>
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function exportWizard(wizard: any) {
  const exportData = {
    name: wizard.name,
    slug: wizard.slug,
    description: wizard.description,
    wizard_type: wizard.wizard_type,
    practice_area: wizard.practice_area,
    technology: wizard.technology,
    form_schema: wizard.form_schema,
    system_prompt: wizard.system_prompt,
    is_active: wizard.is_active,
    is_published: wizard.is_published,
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = (globalThis as any).document.createElement("a");
  a.href = url;
  a.download = `${wizard.slug || "wizard"}.json`;
  (globalThis as any).document.body.appendChild(a);
  a.click();
  (globalThis as any).document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  toast.success("Wizard exported successfully!");
}
