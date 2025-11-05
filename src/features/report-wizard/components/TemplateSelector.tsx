import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Cloud, 
  CloudUpload, 
  Shield, 
  RefreshCw, 
  ShoppingCart, 
  GitBranch, 
  Zap,
  Sparkles
} from "lucide-react";
import { REPORT_TEMPLATES, ReportTemplate } from "../templates";

interface TemplateSelectorProps {
  reportType: "comparison" | "vendor" | "technology" | "practice";
  onSelectTemplate: (template: ReportTemplate) => void;
  onSkip: () => void;
}

const iconMap: Record<string, any> = {
  Cloud,
  CloudUpload,
  Shield,
  RefreshCw,
  ShoppingCart,
  GitBranch,
  Zap,
};

export function TemplateSelector({ reportType, onSelectTemplate, onSkip }: TemplateSelectorProps) {
  const templates = REPORT_TEMPLATES.filter(t => t.reportType === reportType);

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-br from-primary/10 via-primary/5 to-background border-primary/20">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <CardTitle>Quick Start with a Template</CardTitle>
          </div>
          <CardDescription>
            Choose a pre-configured template to get started faster, or skip to start from scratch.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {templates.map((template) => {
          const Icon = iconMap[template.icon] || Cloud;
          
          return (
            <Card 
              key={template.id} 
              className="hover:border-primary/50 transition-all cursor-pointer group"
              onClick={() => onSelectTemplate(template)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{template.name}</CardTitle>
                      <CardDescription className="text-sm mt-1">
                        {template.description}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button 
                  variant="outline" 
                  className="w-full group-hover:bg-primary group-hover:text-primary-foreground"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTemplate(template);
                  }}
                >
                  Use Template
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-center pt-4">
        <Button variant="ghost" onClick={onSkip}>
          Skip and start from scratch
        </Button>
      </div>
    </div>
  );
}