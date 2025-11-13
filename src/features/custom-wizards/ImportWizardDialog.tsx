import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { Upload, CheckCircle2, AlertCircle, Wand2, Copy } from "lucide-react";
import { WizardValidator } from "./WizardValidator";
import { sanitizeJSON, formatJSON, type SanitizationResult } from "@/lib/json-sanitizer";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ImportWizardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ImportWizardDialog({ open, onOpenChange }: ImportWizardDialogProps) {
  const [jsonContent, setJsonContent] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [sanitizationResult, setSanitizationResult] = useState<SanitizationResult | null>(null);
  const queryClient = useQueryClient();

  const handleContentChange = (content: string) => {
    setJsonContent(content);
    
    if (!content.trim()) {
      setSanitizationResult(null);
      return;
    }

    // Run sanitization with slight delay for better UX
    const timer = setTimeout(() => {
      const result = sanitizeJSON(content);
      setSanitizationResult(result);
    }, 300);

    return () => clearTimeout(timer);
  };

  const handleImport = async () => {
    if (!sanitizationResult?.success) {
      toast.error("Please fix JSON errors before importing");
      return;
    }

    setIsImporting(true);

    try {
      const wizardData = sanitizationResult.data;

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
      setSanitizationResult(null);
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error importing wizard:", error);
      toast.error(error.message || "Failed to import wizard");
    } finally {
      setIsImporting(false);
    }
  };

  const handleFormatJSON = () => {
    if (sanitizationResult?.success && sanitizationResult.cleanedJson) {
      const formatted = formatJSON(sanitizationResult.cleanedJson);
      setJsonContent(formatted);
      toast.success("JSON formatted successfully");
    }
  };

  const handleCopyError = () => {
    if (sanitizationResult?.error) {
      const errorText = [
        `Error: ${sanitizationResult.error.message}`,
        sanitizationResult.error.line ? `Line: ${sanitizationResult.error.line}` : null,
        sanitizationResult.error.suggestion ? `Suggestion: ${sanitizationResult.error.suggestion}` : null,
        sanitizationResult.error.snippet ? `\nSnippet:\n${sanitizationResult.error.snippet}` : null,
      ].filter(Boolean).join('\n');
      
      if (typeof globalThis !== 'undefined' && (globalThis as any).navigator?.clipboard) {
        (globalThis as any).navigator.clipboard.writeText(errorText);
        toast.success("Error details copied to clipboard");
      } else {
        toast.error("Clipboard not available");
      }
    }
  };

  const handleFileUpload = (e: any) => {
    const files = e.currentTarget.files;
    const file = files?.[0];
    if (!file) return;

    const reader = new (globalThis as any).FileReader();
    reader.onload = (event: any) => {
      const content = event.target?.result as string;
      handleContentChange(content);
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Wizard from JSON</DialogTitle>
          <DialogDescription>
            Upload a JSON file or paste wizard configuration from ChatGPT or other AI tools.
            <a 
              href="/docs/chatgpt-wizard-generator-prompt.md" 
              target="_blank"
              className="text-primary hover:underline ml-1"
            >
              View ChatGPT prompt template →
            </a>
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

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="json-content">Or Paste JSON Content</Label>
              {sanitizationResult?.success && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleFormatJSON}
                  className="h-7 text-xs"
                >
                  <Wand2 className="w-3 h-3 mr-1" />
                  Format
                </Button>
              )}
            </div>
            <Textarea
              id="json-content"
              value={jsonContent}
              onChange={(e: any) => handleContentChange(e.currentTarget.value)}
              placeholder="Paste wizard JSON here (from ChatGPT, Gemini, or manually created)..."
              rows={12}
              className="font-mono text-sm"
            />
            
            {/* Status Indicator */}
            {sanitizationResult && (
              <div className="text-xs text-muted-foreground">
                {jsonContent.length} characters
              </div>
            )}
          </div>

          {/* Corrections Alert */}
          {sanitizationResult?.corrections && sanitizationResult.corrections.length > 0 && (
            <Alert className="border-primary/20 bg-primary/5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <AlertDescription className="text-sm">
                <div className="font-medium mb-1">Auto-fixed {sanitizationResult.corrections.length} issue(s):</div>
                <ul className="list-disc list-inside space-y-0.5 text-muted-foreground">
                  {sanitizationResult.corrections.map((correction, idx) => (
                    <li key={idx}>{correction}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          {/* Error Alert */}
          {sanitizationResult?.error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm space-y-2">
                <div className="font-medium">JSON Parse Error</div>
                <div>{sanitizationResult.error.message}</div>
                {sanitizationResult.error.line && (
                  <div className="text-xs opacity-90">Line {sanitizationResult.error.line}</div>
                )}
                {sanitizationResult.error.suggestion && (
                  <div className="text-xs opacity-90 italic">{sanitizationResult.error.suggestion}</div>
                )}
                {sanitizationResult.error.snippet && (
                  <pre className="text-xs bg-background/50 p-2 rounded overflow-x-auto mt-2">
                    {sanitizationResult.error.snippet}
                  </pre>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyError}
                  className="mt-2 h-7"
                >
                  <Copy className="w-3 h-3 mr-1" />
                  Copy Error Details
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Validation */}
          {sanitizationResult?.success && sanitizationResult.data && (
            <WizardValidator wizardData={sanitizationResult.data} />
          )}

          <div className="flex items-center justify-between pt-4">
            {/* Status Badge */}
            <div className="flex items-center gap-2 text-sm">
              {sanitizationResult?.success && (
                <div className="flex items-center gap-1.5 text-primary">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="font-medium">Valid JSON</span>
                </div>
              )}
              {sanitizationResult?.error && (
                <div className="flex items-center gap-1.5 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-medium">Invalid JSON</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  setJsonContent("");
                  setSanitizationResult(null);
                }}
                disabled={isImporting}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={isImporting || !sanitizationResult?.success}
              >
                <Upload className="w-4 h-4 mr-2" />
                {isImporting ? "Importing..." : "Import & Validate"}
              </Button>
            </div>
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
