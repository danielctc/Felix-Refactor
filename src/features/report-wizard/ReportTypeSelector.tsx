import { ReportTypeCard } from "@/components/report-studio/ReportTypeCard";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { useWizardTemplates } from "@/features/custom-wizards";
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
    id: "practice",
    name: "Practice Report",
    description: "Evaluate and improve your operational practices and methodologies",
    examples: ["DevOps maturity", "Agile transformation", "Security compliance"],
  },
];

interface ReportTypeSelectorProps {
  selectedType?: string;
  onSelect: (type: string) => void;
}

export function ReportTypeSelector({ selectedType, onSelect }: ReportTypeSelectorProps) {
  const navigate = useNavigate();
  const { data: templates = [], isLoading } = useWizardTemplates({ includeBuiltIn: false });
  
  console.log('[ReportTypeSelector] All templates:', templates);
  
  // Wizard mapping for the 4 main report types
  const reportTypeWizardMap: Record<string, string | null> = {
    comparison: null, // Use legacy form for now
    vendor: "vendor-assessment-comprehensive",
    technology: "technology-evaluation",
    practice: "practice-assessment",
  };
  
  // Sort templates: featured first, then by created date
  const sortedTemplates = templates.sort((a, b) => {
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
  
  const handleReportTypeClick = (typeId: string) => {
    const wizardSlug = reportTypeWizardMap[typeId];
    console.log('[ReportTypeSelector] Click handler triggered:', { typeId, wizardSlug, reportTypeWizardMap });
    if (wizardSlug) {
      console.log('[ReportTypeSelector] Navigating to wizard URL:', `/reports/new?wizardSlug=${wizardSlug}`);
      navigate(`/reports/new?wizardSlug=${wizardSlug}`);
    } else {
      console.log('[ReportTypeSelector] No wizard found, using legacy form for:', typeId);
      // Fallback to old behavior
      onSelect(typeId);
    }
  };

  return (
    <div className="space-y-8">
      {/* Main Report Types Section */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">Guided Report Builds</h2>
          <p className="text-muted-foreground">
            Step-by-step guided reports for common scenarios
          </p>
        </div>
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
              onClick={() => handleReportTypeClick(type.id)}
            />
          ))}
        </div>
      </div>

      {/* Quick Start Templates Section */}
      {sortedTemplates.length > 0 && (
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
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-48 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {sortedTemplates.map((template) => (
                <ReportTemplateCard
                  key={template.id}
                  title={template.name}
                  description={template.description}
                  type="custom-wizard"
                  reportType={template.wizard_type}
                  iconName={template.iconName}
                  tags={template.tags}
                  isFeatured={template.is_featured}
                  isComingSoon={false}
                  onClick={() => navigate(`/reports/new?wizardSlug=${template.slug}`)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
