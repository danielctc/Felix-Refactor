import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Prompt {
  id: string;
  content: string;
  version: string;
  sha256: string;
  scope: string;
  type: string | null;
  is_active: boolean;
  tenant_id: string | null;
  prompt_key: string;
  created_at: string;
}

interface CreatePromptParams {
  content: string;
  version: string;
  scope: "global" | "tenant";
  type?: string;
  tenant_id?: string;
  prompt_key?: string;
}

interface UpdatePromptParams {
  id: string;
  content?: string;
  is_active?: boolean;
}

// Fetch all prompts for admin management
export function usePrompts() {
  return useQuery<Prompt[]>({
    queryKey: ["prompts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("prompt")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Prompt[];
    },
  });
}

// Fetch prompts by scope and type
export function usePromptsByFilter(scope?: string, type?: string) {
  return useQuery<Prompt[]>({
    queryKey: ["prompts", scope, type],
    queryFn: async () => {
      let query = supabase
        .from("prompt")
        .select("*")
        .eq("is_active", true);

      if (scope) {
        query = query.eq("scope", scope);
      }

      if (type !== undefined) {
        if (type === null) {
          query = query.is("type", null);
        } else {
          query = query.eq("type", type);
        }
      }

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) throw error;
      return data as Prompt[];
    },
    enabled: scope !== undefined,
  });
}

// Create a new prompt
export function useCreatePrompt() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: CreatePromptParams) => {
      // Compute SHA-256 hash of the content
      const encoder = new TextEncoder();
      const data = encoder.encode(params.content);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const sha256 = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");

      const { data: prompt, error } = await supabase
        .from("prompt")
        .insert({
          content: params.content,
          version: params.version,
          sha256,
          scope: params.scope,
          type: params.type || null,
          tenant_id: params.tenant_id || null,
          prompt_key: params.prompt_key || "universal_report",
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;
      return prompt;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
      toast({
        title: "Prompt created",
        description: "Your master prompt has been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating prompt",
        description: error instanceof Error ? error.message : "Failed to create prompt",
        variant: "destructive",
      });
    },
  });
}

// Update an existing prompt
export function useUpdatePrompt() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (params: UpdatePromptParams) => {
      const updateData: Record<string, any> = {};

      if (params.content !== undefined) {
        updateData.content = params.content;
        
        // Recompute SHA-256 if content changed
        const encoder = new TextEncoder();
        const data = encoder.encode(params.content);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        updateData.sha256 = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
      }

      if (params.is_active !== undefined) {
        updateData.is_active = params.is_active;
      }

      const { data: prompt, error } = await supabase
        .from("prompt")
        .update(updateData)
        .eq("id", params.id)
        .select()
        .single();

      if (error) throw error;
      return prompt;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
      toast({
        title: "Prompt updated",
        description: "Your changes have been saved successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating prompt",
        description: error instanceof Error ? error.message : "Failed to update prompt",
        variant: "destructive",
      });
    },
  });
}

// Delete a prompt (set is_active to false)
export function useDeactivatePrompt() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (promptId: string) => {
      const { error } = await supabase
        .from("prompt")
        .update({ is_active: false })
        .eq("id", promptId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["prompts"] });
      toast({
        title: "Prompt deactivated",
        description: "The prompt has been deactivated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error deactivating prompt",
        description: error instanceof Error ? error.message : "Failed to deactivate prompt",
        variant: "destructive",
      });
    },
  });
}

// Helper function to preview variable substitution
export function previewPromptSubstitution(
  template: string,
  variables: Record<string, string>
): string {
  let result = template;
  
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `{{${key}}}`;
    result = result.replace(new RegExp(placeholder, "g"), value);
  }
  
  return result;
}

// Get available variable placeholders
export function getAvailableVariables(): Record<string, string> {
  return {
    // Application Settings
    LOGIN_URL: "Login URL for your application",
    HERO_IMAGE_URL: "Hero image URL",
    
    // Design Tokens - Colors
    PRIMARY_COLOR: "Primary brand color (HSL format: '221 83% 53%')",
    SECONDARY_COLOR: "Secondary color (HSL format)",
    ACCENT_COLOR: "Accent color (HSL format)",
    SUCCESS_COLOR: "Success indicator color (HSL format)",
    WARNING_COLOR: "Warning indicator color (HSL format)",
    DANGER_COLOR: "Danger/error color (HSL format)",
    MUTED_COLOR: "Muted/subtle color (HSL format)",
    
    // Design Tokens - Typography
    BRAND_FONT: "Primary font family stack",
    HEADING_FONT: "Heading font family stack",
    MONO_FONT: "Monospace font family stack",
    
    // Report Metadata
    REPORT_TITLE: "Auto-generated report title",
    REPORT_SLUG: "Report URL slug",
    REPORT_TYPE: "Type of report (comparison, vendor, technology, etc.)",
    SUBJECT: "Report subject from user request",
    COMPARISON_ITEMS: "Comma-separated list of items being compared",
    CONTEXT_COUNT: "Number of context bundles/data sources",
    
    // Chart Requirements
    CHART_REQUIREMENTS: "Detailed chart requirements fetched from chart_requirements table based on report_type",
    
    // Chart Types - Data Visualization Components
    RADAR_CHART: "Radar/Spider chart - Use for: Multi-dimensional comparisons, skill assessments, capability matrices. Shows 3-8 metrics on radial axes.",
    BAR_CHART: "Bar chart (vertical) - Use for: Comparing discrete categories, rankings, performance metrics. Best for 2-10 items.",
    HORIZONTAL_BAR_CHART: "Horizontal bar chart - Use for: Long category names, ranked lists, survey responses. Better readability for text labels.",
    LINE_CHART: "Line chart - Use for: Time series data, trends over time, continuous data. Shows progression and patterns.",
    AREA_CHART: "Area chart - Use for: Cumulative values, volume over time, stacked comparisons. Emphasizes magnitude.",
    PIE_CHART: "Pie chart - Use for: Part-to-whole relationships, percentage breakdowns. Best for 3-5 segments only.",
    DONUT_CHART: "Donut chart - Use for: Similar to pie but with center space for key metric. More modern appearance.",
    SCATTER_PLOT: "Scatter plot - Use for: Correlation analysis, distribution patterns, outlier detection. Shows relationship between 2 variables.",
    COMPOSED_CHART: "Composed chart - Use for: Multiple data types (line + bar), dual-axis comparisons. Complex multi-metric views.",
    FUNNEL_CHART: "Funnel chart - Use for: Conversion processes, stage-by-stage dropoff, sales pipelines.",
    TREEMAP: "Treemap - Use for: Hierarchical data, nested categories, proportional area comparison.",
    
    // UI Components - C1 Panel Elements
    SUMMARY_CARD: "Report summary card - Use for: Executive summary, key findings, overview text. Supports markdown formatting.",
    COST_BREAKDOWN_TABLE: "Cost breakdown table - Use for: Itemized pricing, budget analysis, financial comparisons. Includes totals and currency.",
    PARTNERS_GRID: "Partners grid - Use for: Vendor logos, partner displays, sponsor showcases. Responsive grid layout with images.",
    SENTIMENT_QUOTES: "Sentiment quotes card - Use for: Customer testimonials, reviews, feedback highlights. Shows attributed quotes with sentiment.",
    METRIC_BADGES: "Metric badges - Use for: KPIs, key statistics, highlight numbers. Large numbers with labels and icons.",
    COMPARISON_TABLE: "Comparison table - Use for: Feature-by-feature comparison, side-by-side analysis. Checkmarks and cross marks.",
    TIMELINE: "Timeline component - Use for: Roadmaps, project phases, historical events. Chronological visualization.",
    PROGRESS_BARS: "Progress bars - Use for: Completion status, achievement levels, quota tracking. Labeled percentage bars.",
    STAT_CARDS: "Stat cards grid - Use for: Dashboard metrics, multi-KPI displays. 2-4 cards showing numbers with trends.",
    ALERT_BANNERS: "Alert/Info banners - Use for: Important notices, warnings, recommendations. Colored contextual messages.",
  };
}
