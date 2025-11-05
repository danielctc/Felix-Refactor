import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, FileText, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  detailLevel: number;
  chartDensity: number;
  theme: string;
}

const TEMPLATES: ReportTemplate[] = [
  {
    id: "executive",
    name: "Executive Summary",
    description: "Concise overview for decision-makers with key insights and recommendations",
    icon: <Sparkles className="h-8 w-8" />,
    detailLevel: 1000,
    chartDensity: 5,
    theme: "professional",
  },
  {
    id: "standard",
    name: "Standard Report",
    description: "Balanced analysis with comprehensive coverage and data visualization",
    icon: <FileText className="h-8 w-8" />,
    detailLevel: 2500,
    chartDensity: 12,
    theme: "default",
  },
  {
    id: "deep-dive",
    name: "Deep Dive Analysis",
    description: "Detailed technical evaluation with extensive charts and research",
    icon: <Zap className="h-8 w-8" />,
    detailLevel: 4000,
    chartDensity: 18,
    theme: "vibrant",
  },
];

interface TemplateSelectorProps {
  selectedTemplate?: string;
  onSelect: (template: ReportTemplate) => void;
  onSkip: () => void;
}

export function TemplateSelector({ selectedTemplate, onSelect, onSkip }: TemplateSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Choose a Template</CardTitle>
        <CardDescription>
          Select a pre-configured template to get started quickly, or skip to customize from scratch
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEMPLATES.map((template) => (
            <Card
              key={template.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-md",
                selectedTemplate === template.id && "ring-2 ring-primary"
              )}
              onClick={() => onSelect(template)}
            >
              <CardHeader>
                <div className="flex flex-col items-center text-center gap-3">
                  <div className="text-primary">{template.icon}</div>
                  <div>
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <CardDescription className="text-sm mt-2">
                      {template.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
        
        <div className="flex justify-center pt-4">
          <Button variant="ghost" onClick={onSkip}>
            Skip templates and customize from scratch
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
