import { useEffect } from "react";
import { Zap } from "lucide-react";

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  detailLevel: "comprehensive";
  chartDensity: number;
  theme: string;
}

// All reports now use comprehensive detail level
const DEFAULT_TEMPLATE: ReportTemplate = {
  id: "comprehensive",
  name: "Comprehensive Report",
  description: "Detailed analysis with extensive charts and research",
  icon: <Zap className="h-8 w-8" />,
  detailLevel: "comprehensive",
  chartDensity: 18,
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
