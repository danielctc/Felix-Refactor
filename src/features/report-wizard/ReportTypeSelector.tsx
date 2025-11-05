import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GitCompare, Building2, Cpu, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportType {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  examples: string[];
}

const REPORT_TYPES: ReportType[] = [
  {
    id: "comparison",
    name: "Comparison Report",
    description: "Compare multiple vendors, technologies, or solutions side-by-side",
    icon: <GitCompare className="h-8 w-8" />,
    examples: ["AWS vs GCP vs Azure", "Salesforce vs HubSpot", "React vs Vue vs Angular"],
  },
  {
    id: "vendor",
    name: "Vendor Report",
    description: "Deep-dive analysis of a single vendor or product",
    icon: <Building2 className="h-8 w-8" />,
    examples: ["Salesforce evaluation", "Microsoft 365 assessment", "Snowflake review"],
  },
  {
    id: "technology",
    name: "Technology Report",
    description: "Evaluate a technology stack or category",
    icon: <Cpu className="h-8 w-8" />,
    examples: ["CRM platform analysis", "CI/CD tools review", "Cloud infrastructure"],
  },
  {
    id: "practice",
    name: "Practice Report",
    description: "Best practices, methodologies, and implementation guides",
    icon: <BookOpen className="h-8 w-8" />,
    examples: ["DevOps practices", "Agile methodology", "Security frameworks"],
  },
];

interface ReportTypeSelectorProps {
  selectedType?: string;
  onSelect: (type: string) => void;
}

export function ReportTypeSelector({ selectedType, onSelect }: ReportTypeSelectorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {REPORT_TYPES.map((type) => (
        <Card
          key={type.id}
          className={cn(
            "cursor-pointer transition-all hover:shadow-md",
            selectedType === type.id && "ring-2 ring-primary"
          )}
          onClick={() => onSelect(type.id)}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="text-primary">{type.icon}</div>
              <div>
                <CardTitle className="text-lg">{type.name}</CardTitle>
                <CardDescription className="text-sm mt-1">
                  {type.description}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              <p className="font-medium mb-2">Examples:</p>
              <ul className="list-disc list-inside space-y-1">
                {type.examples.map((example, i) => (
                  <li key={i}>{example}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
