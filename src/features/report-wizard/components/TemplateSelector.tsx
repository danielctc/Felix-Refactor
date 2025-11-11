import { useEffect } from "react";
import { Zap } from "lucide-react";
import { type ReportTemplate } from "../templates";

// All reports now use comprehensive detail level
const DEFAULT_TEMPLATE: ReportTemplate = {
  id: "comprehensive",
  name: "Comprehensive Report",
  description: "Detailed analysis with extensive charts and research",
  tone: 50,
  theme: "default",
};

interface TemplateSelectorProps {
  selectedTemplate?: string;
  onSelect: (template: ReportTemplate) => void;
}

export function TemplateSelector({ onSelect }: TemplateSelectorProps) {
  // Auto-select comprehensive template on mount
  useEffect(() => {
    onSelect(DEFAULT_TEMPLATE);
  }, [onSelect]);

  return null; // No UI needed - auto-selection only
}
