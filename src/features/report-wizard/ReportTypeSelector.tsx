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
  const { data: templates = [], isLoading } = useTemplateGallery();
  
  console.log('[ReportTypeSelector] All templates:', templates);
  
  // Get featured templates for quick access
  const featuredTemplates = templates
    .filter(t => t.isFeatured && !t.isComingSoon)
    .slice(0, 4);

  // Get ALL custom wizard templates (not just practice ones)
  const customWizardTemplates = templates
    .filter(t => t.type === 'custom-wizard' && !t.isFeatured && !t.isComingSoon);
  
  console.log('[ReportTypeSelector] Custom wizard templates:', customWizardTemplates);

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
              onClick={() => onSelect(type.id)}
            />
          ))}
        </div>
      </div>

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

      {/* Predefined Report Templates Section */}
      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">Predefined Report Templates</h2>
          <p className="text-muted-foreground">
            Specialized templates for specific scenarios and industries
          </p>
        </div>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        ) : customWizardTemplates.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {customWizardTemplates.map((template) => {
              console.log('[ReportTypeSelector] Rendering custom wizard template:', {
                title: template.title,
                wizardId: template.wizardId,
                type: template.type,
                isFeatured: template.isFeatured,
              });
              
              const handleTemplateClick = () => {
                console.log('[ReportTypeSelector] DIRECT CLICK HANDLER:', template.title);
                alert(`Clicked: ${template.title}`); // Visual confirmation
                if (template.wizardId) {
                  console.log('[ReportTypeSelector] Navigating to:', `/reports/new?wizardId=${template.wizardId}`);
                  navigate(`/reports/new?wizardId=${template.wizardId}`);
                } else if (template.reportType) {
                  console.log('[ReportTypeSelector] Selecting report type:', template.reportType);
                  onSelect(template.reportType);
                }
              };
              
              return (
                <div key={template.id} className="relative">
                  <ReportTemplateCard
                    title={template.title}
                    description={template.description}
                    type={template.type}
                    reportType={template.reportType}
                    iconName={template.iconName}
                    tags={template.tags}
                    isFeatured={false}
                    isComingSoon={template.isComingSoon}
                    onClick={handleTemplateClick}
                  />
                  {/* Emergency backup clickable overlay */}
                  <div
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleTemplateClick();
                    }}
                    className="absolute inset-0 cursor-pointer"
                    style={{ zIndex: 10 }}
                    title={`Click to open ${template.title}`}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center p-8 border border-dashed rounded-lg">
            <p className="text-muted-foreground">No custom wizard templates available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
