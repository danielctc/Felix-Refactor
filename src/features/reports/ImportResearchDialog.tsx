import { useState } from "react";
import { Upload, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

const REPORT_CATEGORIES = [
  { value: "markets-finance", label: "Markets & Investment & Finance" },
  { value: "companies-products", label: "Companies & Products" },
  { value: "history-society", label: "History & Society" },
  { value: "healthcare", label: "Healthcare" },
  { value: "compliance-regulatory", label: "Compliance & Regulatory" },
  { value: "science-technology", label: "Science & Technology" },
  { value: "miscellaneous", label: "Miscellaneous" },
];

interface ImportResearchDialogProps {
  onImportSuccess?: () => void;
}

export function ImportResearchDialog({ onImportSuccess }: ImportResearchDialogProps) {
  const { isAdmin, loading: roleLoading } = useRequireAdmin({ redirectTo: null });
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [timeFocus, setTimeFocus] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const { toast } = useToast();

  // Don't render if not admin
  if (roleLoading || !isAdmin) {
    return null;
  }

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke("import-research-markdown", {
        body: {
          title,
          question,
          category,
          markdown,
          timeFocus: timeFocus || undefined,
          targetAudience: targetAudience || undefined,
          isPublic,
        },
      });

      if (error) throw error;

      toast({
        title: "Import successful",
        description: `Report "${title}" has been imported and converted to UK English.`,
      });

      // Reset form
      setTitle("");
      setQuestion("");
      setCategory("");
      setMarkdown("");
      setTimeFocus("");
      setTargetAudience("");
      setIsPublic(false);
      setIsOpen(false);

      // Notify parent
      onImportSuccess?.();
    } catch (error: any) {
      console.error("Import error:", error);
      toast({
        title: "Import failed",
        description: error.message || "An error occurred during import",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const wordCount = markdown.trim().split(/\s+/).filter(Boolean).length;
  const charCount = markdown.length;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          Import Research
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import Research Report</DialogTitle>
          <DialogDescription>
            Import markdown from external sources (Google Deep Research, Perplexity, etc.). The
            system will convert to UK English and extract chart data.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleImport} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="import-title">Report Title *</Label>
              <Input
                id="import-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. The Future of Open Web"
                required
              />
            </div>
            <div>
              <Label htmlFor="import-category">Category *</Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="import-question">Research Question *</Label>
            <Textarea
              id="import-question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What question does this research answer?"
              rows={2}
              required
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="import-time">Time Focus</Label>
              <Input
                id="import-time"
                value={timeFocus}
                onChange={(e) => setTimeFocus(e.target.value)}
                placeholder="e.g. 2025-2030"
              />
            </div>
            <div>
              <Label htmlFor="import-audience">Target Audience</Label>
              <Input
                id="import-audience"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g. executives, investors"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="import-markdown">Markdown Content *</Label>
            <Textarea
              id="import-markdown"
              value={markdown}
              onChange={(e) => setMarkdown(e.target.value)}
              placeholder="Paste your markdown content here..."
              rows={12}
              className="font-mono text-sm"
              required
            />
            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
              <span>
                {wordCount.toLocaleString()} words • {charCount.toLocaleString()} characters
              </span>
              {markdown && (
                <span className="text-green-600 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Ready to process
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="import-public">Make Public</Label>
              <p className="text-sm text-muted-foreground">
                Allow non-premium users to view this report
              </p>
            </div>
            <Switch
              id="import-public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isProcessing}>
              {isProcessing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Import & Process
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
