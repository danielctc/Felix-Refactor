import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";

interface ReportType {
  id: string;
  name: string;
  description: string;
  examples: string[];
  comingSoon?: boolean;
}

const REPORT_TYPES: ReportType[] = [
  {
    id: "comparison",
    name: "Comparison Report",
    description: "Compare multiple vendors, technologies, or solutions side-by-side",
    examples: ["AWS vs GCP vs Azure", "Salesforce vs HubSpot", "React vs Vue vs Angular"],
  },
  {
    id: "vendor",
    name: "Vendor Report",
    description: "Deep-dive analysis of a single vendor or product",
    examples: ["Salesforce evaluation", "Microsoft 365 assessment", "Snowflake review"],
  },
  {
    id: "technology",
    name: "Technology Report",
    description: "Evaluate a technology stack or category",
    examples: ["CRM platform analysis", "CI/CD tools review", "Cloud infrastructure"],
  },
  {
    id: "practice-agile",
    name: "Agile Transformation",
    description: "Agile transformation, sprint planning, and team practices",
    examples: ["Agile adoption roadmap", "Scrum implementation", "Sprint optimisation"],
  },
  {
    id: "practice-devops",
    name: "DevOps & CI/CD",
    description: "DevOps practices, automation, and continuous delivery",
    examples: ["CI/CD pipeline setup", "DevOps maturity", "Automation strategy"],
    comingSoon: true,
  },
  {
    id: "practice-security",
    name: "Security & Compliance",
    description: "Security frameworks, compliance requirements, and risk management",
    examples: ["Security audit", "NIST framework", "Compliance roadmap"],
    comingSoon: true,
  },
  {
    id: "practice-cloud",
    name: "Cloud Strategy",
    description: "Cloud migration, architecture, and optimisation strategies",
    examples: ["Cloud migration plan", "Multi-cloud strategy", "Cost optimisation"],
    comingSoon: true,
  },
  {
    id: "practice-data",
    name: "Data & Analytics",
    description: "Data governance, analytics platforms, and BI strategies",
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
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {REPORT_TYPES.map((type) => (
        <ReportTypeCard
          key={type.id}
          id={type.id}
          name={type.name}
          description={type.description}
          examples={type.examples}
          isSelected={selectedType === type.id}
          isComingSoon={type.comingSoon}
          onClick={() => onSelect(type.id)}
        />
      ))}
    </div>
  );
}
