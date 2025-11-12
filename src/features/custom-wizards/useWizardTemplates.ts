import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";

export interface WizardTemplate {
  id: string;
  name: string;
  slug: string;
  description: string;
  wizard_type: string;
  practice_area?: string;
  technology?: string;
  form_schema: {
    sections?: Array<{
      id: string;
      title: string;
      description?: string;
    }>;
    fields: Array<{
      id: string;
      section?: string;
      type: string;
      label: string;
      placeholder?: string;
      required?: boolean;
      options?: Array<{ value: string; label: string }>;
      min?: number;
      max?: number;
      rows?: number;
    }>;
  };
  system_prompt?: string;
  is_featured?: boolean;
  is_published: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  iconName?: string;
  tags: string[];
}

interface UseWizardTemplatesOptions {
  wizard_type?: string;
  practice_area?: string;
  technology?: string;
  includeBuiltIn?: boolean;
}

export const useWizardTemplates = (options?: UseWizardTemplatesOptions) => {
  return useQuery({
    queryKey: ["wizard-templates", options],
    queryFn: async () => {
      const templates: WizardTemplate[] = [];

      // Fetch all custom wizards
      let query = supabase
        .from("custom_wizards")
        .select("*")
        .eq("is_active", true)
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (options?.wizard_type) {
        query = query.eq("wizard_type", options.wizard_type);
      }
      if (options?.practice_area) {
        query = query.eq("practice_area", options.practice_area);
      }
      if (options?.technology) {
        query = query.eq("technology", options.technology);
      }

      const { data: wizardsData } = await query;

      if (wizardsData) {
        wizardsData.forEach((wizard) => {
          const identity = getReportTypeIdentity(wizard.wizard_type);
          templates.push({
            ...wizard,
            form_schema: wizard.form_schema as any,
            iconName: identity.icon.name,
            tags: [
              wizard.wizard_type,
              wizard.practice_area,
              wizard.technology,
            ].filter(Boolean) as string[],
            is_featured: false,
          });
        });
      }

      // Optionally add built-in report types as fallback templates
      if (options?.includeBuiltIn !== false) {
        const reportTypes = [
          {
            id: "comparison",
            name: "Comparison Report",
            description: "Compare multiple vendors or technologies",
            wizard_type: "comparison",
          },
          {
            id: "vendor",
            name: "Vendor Assessment",
            description: "Evaluate a specific vendor or product",
            wizard_type: "vendor",
          },
          {
            id: "technology",
            name: "Technology Evaluation",
            description: "Analyze a technology or platform",
            wizard_type: "technology",
          },
          {
            id: "practice",
            name: "Practice Assessment",
            description: "Evaluate organizational practices",
            wizard_type: "practice",
          },
        ];

        reportTypes.forEach((reportType) => {
          const identity = getReportTypeIdentity(reportType.wizard_type);
          templates.push({
            id: `type-${reportType.id}`,
            name: reportType.name,
            slug: reportType.id,
            description: reportType.description,
            wizard_type: reportType.wizard_type,
            form_schema: {
              fields: [
                {
                  id: "reportName",
                  type: "text",
                  label: "Report Name",
                  required: true,
                },
              ],
            },
            is_published: true,
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            iconName: identity.icon.name,
            tags: ["Basic Template"],
          });
        });
      }

      return templates;
    },
  });
};
