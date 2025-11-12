import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";

export interface TemplateItem {
  id: string;
  title: string;
  description: string;
  type: 'quick-start' | 'custom-wizard' | 'report-type';
  reportType?: string;
  iconName?: string;
  tags: string[];
  isFeatured: boolean;
  isComingSoon: boolean;
  params?: Record<string, any>;
  wizardId?: string;
  usageCount?: number;
}

export const useTemplateGallery = () => {
  return useQuery({
    queryKey: ["template-gallery"],
    queryFn: async () => {
      const templates: TemplateItem[] = [];

      // Fetch Quick Start Templates
      const { data: quickStartData } = await supabase
        .from("quick_start_templates")
        .select("*")
        .eq("is_active", true)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (quickStartData) {
        quickStartData.forEach((template) => {
          const params = template.params as Record<string, any> || {};
          // Extract base report type from params.type or params.reportType
          const rawReportType = params.type || params.reportType;
          // Handle practice subtypes (e.g., 'practice-agile' -> 'practice')
          const reportType = rawReportType?.startsWith('practice-') 
            ? 'practice' 
            : rawReportType;
          
          templates.push({
            id: template.id,
            title: template.title,
            description: template.description || "",
            type: params.wizardId ? 'custom-wizard' : 'quick-start',
            reportType: reportType || undefined,
            iconName: template.icon_name,
            tags: [template.type_label || "Template"],
            isFeatured: template.is_featured || false,
            isComingSoon: template.coming_soon || false,
            params,
            wizardId: params.wizardId,
            usageCount: 0,
          });
        });
      }

      // Fetch Custom Wizards not linked to Quick Start Templates
      const { data: wizardsData } = await supabase
        .from("custom_wizards")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (wizardsData) {
        const linkedWizardIds = quickStartData
          ?.map((t) => (t.params as any)?.wizardId)
          .filter(Boolean) || [];

        wizardsData
          .filter((wizard) => !linkedWizardIds.includes(wizard.id))
          .forEach((wizard) => {
            const formSchema = wizard.form_schema as any || {};
            templates.push({
              id: wizard.id,
              title: wizard.name,
              description: wizard.description || "Custom multi-step wizard",
              type: 'custom-wizard',
              reportType: wizard.wizard_type || undefined,
              iconName: "Sparkles",
              tags: ["Custom Wizard", wizard.practice_area || wizard.technology || "Advanced"].filter(Boolean),
              isFeatured: false,
              isComingSoon: false,
              wizardId: wizard.id,
              usageCount: 0,
            });
          });
      }

      // Add built-in report types as fallback
      const reportTypes = [
        { id: 'comparison', name: 'Comparison Report', description: 'Compare multiple vendors or technologies' },
        { id: 'vendor', name: 'Vendor Assessment', description: 'Evaluate a specific vendor or product' },
        { id: 'technology', name: 'Technology Evaluation', description: 'Analyze a technology or platform' },
        { id: 'practice', name: 'Practice Assessment', description: 'Evaluate organizational practices' },
      ];

      reportTypes.forEach((reportType) => {
        const identity = getReportTypeIdentity(reportType.id);
        templates.push({
          id: `type-${reportType.id}`,
          title: reportType.name,
          description: reportType.description,
          type: 'report-type',
          reportType: reportType.id,
          iconName: identity.icon.name,
          tags: ["Basic Template"],
          isFeatured: false,
          isComingSoon: false,
          params: { type: reportType.id },
          usageCount: 0,
        });
      });

      return templates;
    },
  });
};
