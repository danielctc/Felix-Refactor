import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, FileText, Zap } from "lucide-react";
import { type ReportTemplate } from "../templates";

const TEMPLATE_OPTIONS: ReportTemplate[] = [
  {
    id: "comprehensive",
    name: "Comprehensive Analysis",
    description: "Detailed, in-depth report with extensive research, multiple charts, and thorough analysis",
    tone: 50,
    theme: "default",
  },
  {
    id: "balanced",
    name: "Balanced Report",
    description: "Standard report with key insights, essential charts, and balanced depth",
    tone: 50,
    theme: "professional",
  },
  {
    id: "quick",
    name: "Quick Overview",
    description: "Streamlined report focusing on key findings and essential information",
    tone: 50,
    theme: "vibrant",
  },
];

interface TemplateSelectorProps {
  selectedTemplate?: string;
  onSelect: (template: ReportTemplate) => void;
}

export function TemplateSelector({ onSelect, selectedTemplate }: TemplateSelectorProps) {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">Choose Your Report Style</h2>
        <p className="text-muted-foreground">
          Select the level of detail and analysis for your report
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {TEMPLATE_OPTIONS.map((template) => (
          <Card
            key={template.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedTemplate === template.id
                ? "ring-2 ring-primary shadow-lg"
                : "hover:border-primary/50"
            }`}
            onClick={() => onSelect(template)}
          >
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                {template.id === "comprehensive" && (
                  <Sparkles className="h-5 w-5 text-primary" />
                )}
                {template.id === "balanced" && (
                  <FileText className="h-5 w-5 text-primary" />
                )}
                {template.id === "quick" && (
                  <Zap className="h-5 w-5 text-primary" />
                )}
                <CardTitle className="text-lg">{template.name}</CardTitle>
              </div>
              <CardDescription>{template.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                {template.id === "comprehensive" && (
                  <ul className="list-disc list-inside space-y-1">
                    <li>Maximum detail and depth</li>
                    <li>Multiple visualizations</li>
                    <li>Extensive research</li>
                  </ul>
                )}
                {template.id === "balanced" && (
                  <ul className="list-disc list-inside space-y-1">
                    <li>Good balance of detail</li>
                    <li>Key charts and insights</li>
                    <li>Professional tone</li>
                  </ul>
                )}
                {template.id === "quick" && (
                  <ul className="list-disc list-inside space-y-1">
                    <li>Essential information</li>
                    <li>Focused insights</li>
                    <li>Faster generation</li>
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-center">
        <Button
          variant="outline"
          onClick={() => onSelect(TEMPLATE_OPTIONS[0])}
        >
          Continue with Comprehensive (Recommended)
        </Button>
      </div>
    </div>
  );
}
