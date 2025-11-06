import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GitCompare, Building2, Cpu, BookOpen, Shield, Cloud, Cog, Users, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface ReportType {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  examples: string[];
  comingSoon?: boolean;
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
    id: "practice-agile",
    name: "Agile Transformation",
    description: "Agile transformation, sprint planning, and team practices",
    icon: <Users className="h-8 w-8" />,
    examples: ["Agile adoption roadmap", "Scrum implementation", "Sprint optimization"],
  },
  {
    id: "practice-devops",
    name: "DevOps & CI/CD",
    description: "DevOps practices, automation, and continuous delivery",
    icon: <Cog className="h-8 w-8" />,
    examples: ["CI/CD pipeline setup", "DevOps maturity", "Automation strategy"],
    comingSoon: true,
  },
  {
    id: "practice-security",
    name: "Security & Compliance",
    description: "Security frameworks, compliance requirements, and risk management",
    icon: <Shield className="h-8 w-8" />,
    examples: ["Security audit", "NIST framework", "Compliance roadmap"],
    comingSoon: true,
  },
  {
    id: "practice-cloud",
    name: "Cloud Strategy",
    description: "Cloud migration, architecture, and optimization strategies",
    icon: <Cloud className="h-8 w-8" />,
    examples: ["Cloud migration plan", "Multi-cloud strategy", "Cost optimization"],
    comingSoon: true,
  },
  {
    id: "practice-data",
    name: "Data & Analytics",
    description: "Data governance, analytics platforms, and BI strategies",
    icon: <BookOpen className="h-8 w-8" />,
    examples: ["Data strategy", "BI implementation", "Analytics maturity"],
    comingSoon: true,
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
            "transition-all",
            !type.comingSoon && "cursor-pointer hover:shadow-md",
            type.comingSoon && "opacity-60 cursor-not-allowed",
            selectedType === type.id && "ring-2 ring-primary"
          )}
          onClick={() => !type.comingSoon && onSelect(type.id)}
        >
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className={cn("text-primary", type.comingSoon && "opacity-50")}>{type.icon}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">{type.name}</CardTitle>
                  {type.comingSoon && (
                    <Badge variant="secondary" className="text-xs">Coming Soon</Badge>
                  )}
                </div>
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
