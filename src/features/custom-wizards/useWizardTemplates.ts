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
  is_featured: boolean;
  featured_order: number | null;
  usage_count: number;
  last_used_at: string | null;
  icon_name: string;
  tags: string[];
  is_published: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface UseWizardTemplatesOptions {
  wizard_type?: string;
  practice_area?: string;
  technology?: string;
  featured_only?: boolean;
  sort_by?: 'name' | 'usage' | 'recent' | 'featured';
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
        .eq("is_published", true);

      // Apply filters
      if (options?.wizard_type) {
        query = query.eq("wizard_type", options.wizard_type);
      }
      if (options?.practice_area) {
        query = query.eq("practice_area", options.practice_area);
      }
      if (options?.technology) {
        query = query.eq("technology", options.technology);
      }
      if (options?.featured_only) {
        query = query.eq("is_featured", true);
      }

      // Apply sorting
      switch (options?.sort_by) {
        case 'usage':
          query = query.order("usage_count", { ascending: false });
          break;
        case 'recent':
          query = query.order("last_used_at", { ascending: false, nullsFirst: false });
          break;
        case 'featured':
          query = query.order("is_featured", { ascending: false })
                       .order("featured_order", { ascending: true, nullsFirst: false })
                       .order("name", { ascending: true });
          break;
        case 'name':
        default:
          query = query.order("name");
          break;
      }

      const { data: wizardsData } = await query;

      if (wizardsData) {
        wizardsData.forEach((wizard) => {
          const identity = getReportTypeIdentity(wizard.wizard_type);
          templates.push({
            ...wizard,
            description: wizard.description || '',
            practice_area: wizard.practice_area || undefined,
            technology: wizard.technology || undefined,
            system_prompt: wizard.system_prompt || undefined,
            created_at: wizard.created_at || new Date().toISOString(),
            updated_at: wizard.updated_at || new Date().toISOString(),
            form_schema: wizard.form_schema as any,
            icon_name: wizard.icon_name || identity.icon.name,
            tags: wizard.tags || [
              wizard.wizard_type,
              wizard.practice_area,
              wizard.technology,
            ].filter(Boolean) as string[],
            is_featured: wizard.is_featured || false,
            featured_order: wizard.featured_order || null,
            usage_count: wizard.usage_count || 0,
            last_used_at: wizard.last_used_at || null,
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
            icon_name: identity.icon.name,
            tags: ["Basic Template"],
            is_featured: false,
            featured_order: null,
            usage_count: 0,
            last_used_at: null,
          });
        });
      }

      return templates;
    },
  });
};
