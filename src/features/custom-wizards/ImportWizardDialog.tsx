import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useSaveCustomWizard } from "./hooks";
import { toast } from "sonner";
import { Download, Upload } from "lucide-react";

interface ImportWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ImportWizardDialog = ({ open, onOpenChange }: ImportWizardDialogProps) => {
  const [jsonData, setJsonData] = useState("");
  const saveMutation = useSaveCustomWizard();

  const handleImport = () => {
    try {
      const wizard = JSON.parse(jsonData);
      
      // Validate required fields
      if (!wizard.name || !wizard.wizard_type || !wizard.form_schema) {
        toast.error("Invalid wizard format. Missing required fields: name, wizard_type, form_schema");
        return;
      }

      saveMutation.mutate(wizard, {
        onSuccess: () => {
          onOpenChange(false);
          setJsonData("");
          toast.success("Wizard imported successfully");
        }
      });
    } catch (error) {
      toast.error("Invalid JSON format");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const json = JSON.parse(event.target?.result as string);
          setJsonData(JSON.stringify(json, null, 2));
        } catch (err) {
          toast.error("Invalid JSON file");
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Wizard</DialogTitle>
          <DialogDescription>
            Upload a wizard JSON file or paste the JSON data directly
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Upload JSON File</Label>
            <div className="flex gap-2">
              <Button variant="outline" className="w-full" asChild>
                <label className="cursor-pointer">
                  <Upload className="w-4 h-4 mr-2" />
                  Choose File
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </Button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or paste JSON</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="json">Wizard JSON</Label>
            <Textarea
              id="json"
              value={jsonData}
              onChange={(e) => setJsonData(e.currentTarget.value)}
              rows={20}
              className="font-mono text-sm"
              placeholder='{"name": "My Wizard", "wizard_type": "technology", "form_schema": {...}}'
            />
          </div>

          <div className="bg-muted p-4 rounded-lg text-sm">
            <p className="font-medium mb-2">Required Fields:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>name: Wizard name</li>
              <li>wizard_type: Type (practice, technology, vendor, comparison, custom)</li>
              <li>form_schema: JSON object with fields array</li>
            </ul>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleImport} disabled={saveMutation.isPending || !jsonData}>
            {saveMutation.isPending ? "Importing..." : "Import Wizard"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Export wizard utility
export const exportWizard = (wizard: any) => {
  const exportData = {
    name: wizard.name,
    description: wizard.description,
    wizard_type: wizard.wizard_type,
    practice_area: wizard.practice_area,
    technology: wizard.technology,
    form_schema: wizard.form_schema,
    system_prompt: wizard.system_prompt,
    version: "1.0",
    exported_at: new Date().toISOString(),
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${wizard.slug || wizard.name.toLowerCase().replace(/\s+/g, "-")}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  toast.success("Wizard exported successfully");
};
