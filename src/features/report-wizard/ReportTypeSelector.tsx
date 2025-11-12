import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { useTemplateGallery } from "@/features/report-wizard/hooks/useTemplateGallery";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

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
  const navigate = useNavigate();
  const { data: templates = [], isLoading } = useTemplateGallery();
  
  // Get featured templates for quick access
  const featuredTemplates = templates
    .filter(t => t.isFeatured && !t.isComingSoon)
    .slice(0, 4);

  // Get practice templates for the Practice Builder section
  const practiceTemplates = templates
    .filter(t => t.reportType === 'practice' || t.reportType?.startsWith('practice-'))
    .slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Featured Quick Start Templates */}
      {featuredTemplates.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h3 className="text-lg font-semibold">Quick Start Templates</h3>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/reports/templates')}
              className="group"
            >
              Browse All
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
          
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {featuredTemplates.map((template) => (
                <ReportTemplateCard
                  key={template.id}
                  title={template.title}
                  description={template.description}
                  type={template.type}
                  reportType={template.reportType}
                  iconName={template.iconName}
                  tags={template.tags}
                  isFeatured={template.isFeatured}
                  isComingSoon={template.isComingSoon}
                  onClick={() => {
                    if (template.wizardId) {
                      navigate(`/reports/new?wizardId=${template.wizardId}`);
                    } else if (template.type === 'quick-start' && template.params) {
                      const params = new URLSearchParams(
                        Object.entries(template.params).reduce((acc, [key, value]) => {
                          acc[key] = typeof value === 'string' ? value : JSON.stringify(value);
                          return acc;
                        }, {} as Record<string, string>)
                      );
                      navigate(`/reports/build?${params.toString()}`);
                    } else if (template.reportType) {
                      onSelect(template.reportType);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Practice Builder Section */}
      {practiceTemplates.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Practice Builder</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/reports/templates?category=practice')}
              className="group"
            >
              View All Practice Reports
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {practiceTemplates.map((template) => (
              <ReportTemplateCard
                key={template.id}
                title={template.title}
                description={template.description}
                type={template.type}
                reportType={template.reportType}
                iconName={template.iconName}
                tags={template.tags}
                isFeatured={false}
                isComingSoon={template.isComingSoon}
                onClick={() => {
                  if (template.wizardId) {
                    navigate(`/reports/new?wizardId=${template.wizardId}`);
                  } else if (template.reportType) {
                    onSelect(template.reportType);
                  }
                }}
              />
            ))}
          </div>
        </div>
      )}

      {/* Traditional Report Types */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Or Start from Scratch</h3>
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
      </div>
    </div>
  );
}
