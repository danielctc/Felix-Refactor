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
  short_title: string | null;
  version_note: string | null;
  role: string;
  control_frame_template: string | null;
  practice_area?: string | null;
  is_template?: boolean | null;
}

interface CreatePromptParams {
  content: string;
  version: string;
  scope: "global" | "tenant";
  type?: string;
  tenant_id?: string;
  prompt_key?: string;
  short_title?: string | null;
  version_note?: string | null;
  role?: string | null;
  control_frame_template?: string | null;
}

interface UpdatePromptParams {
  id: string;
  content?: string;
  is_active?: boolean;
  short_title?: string | null;
  version_note?: string | null;
  role?: string | null;
  control_frame_template?: string | null;
}

export interface SampleReportPromptMeta {
  id: string;
  version: string;
  scope: string;
  type: string | null;
  sha256: string;
  preview: string;
}

export interface SampleReportControlFrame {
  id: string;
  name: string;
  description: string;
  persona: string;
  subject: {
    title: string;
    slug: string;
    report_type: string;
    timeframe: string;
    comparison_set: string[];
  };
  guardrails: string[];
  tools: string[];
}

export interface SampleReportSection {
  key: string;
  title: string;
  summary: string;
  insights: string[];
  validation: {
    status: "passed" | "warning" | "failed";
    message?: string;
  };
}

export interface SampleReportToolLog {
  tool: string;
  status: "success" | "error";
  duration_ms: number;
  raw_output: string;
}

export interface SampleReportValidationFailure {
  name: string;
  severity: "warning" | "error";
  message: string;
}

export interface SampleReportRun {
  run_id: string;
  started_at: string;
  completed_at: string;
  duration_ms: number;
  status: "success" | "error";
  sections: SampleReportSection[];
  tool_logs: SampleReportToolLog[];
  validation_failures: SampleReportValidationFailure[];
  raw_output: Record<string, unknown>;
}

export interface SampleReportResult {
  prompt: SampleReportPromptMeta;
  control_frame: SampleReportControlFrame;
  run: SampleReportRun;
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
      return data as unknown as Prompt[];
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
      return data as unknown as Prompt[];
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
          short_title: params.short_title || null,
          version_note: params.version_note || null,
          role: params.role || "system",
          control_frame_template: params.control_frame_template || null,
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

      if (params.short_title !== undefined) {
        updateData.short_title = params.short_title;
      }

      if (params.version_note !== undefined) {
        updateData.version_note = params.version_note;
      }

      if (params.role !== undefined) {
        updateData.role = params.role;
      }

      if (params.control_frame_template !== undefined) {
        updateData.control_frame_template = params.control_frame_template;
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

export function useRunSampleReport() {
  const { toast } = useToast();

  return useMutation<SampleReportResult, Error, string | undefined>({
    mutationFn: async (promptId) => {
      const { data, error } = await supabase.functions.invoke("run-sample-report", {
        body: promptId ? { prompt_id: promptId } : {},
      });

      if (error) {
        const message = error instanceof Error ? error.message : (error as { message?: string }).message;
        throw new Error(message || "Failed to run sample report");
      }

      if (!data) {
        throw new Error("Sample report did not return any data");
      }

      return data as SampleReportResult;
    },
    onError: (error) => {
      toast({
        title: "Sample run failed",
        description: error instanceof Error ? error.message : "Unable to run sample report",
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
    
    // Localization
    CURRENCY: "Currency symbol - Always '$' for all reports",
    LOCALE: "Language/region setting - Always 'en-US' for US English spelling and formatting",
    
    // Chart Requirements
    CHART_REQUIREMENTS: "Detailed chart requirements from chart_requirements table based on report_type",
    
    // Thesys Chart Components (Latest)
    BAR_CHART: "BarChart - Vertical bars for category comparison. Props: data, xKey, yKey, title. Best for 2-10 items.",
    BAR_CHART_V2: "BarChartV2 - Enhanced bar chart with grouped/stacked variants. Props: chartData{data,series}, variant:'grouped'|'stacked', xAxisLabel, yAxisLabel, title.",
    LINE_CHART: "LineChart - Time series and trend visualization. Props: data, xKey, yKey, title. Shows continuous progression.",
    AREA_CHART: "AreaChart - Filled area under line for volume/cumulative data. Props: data, xKey, yKey, title. Emphasizes magnitude.",
    PIE_CHART: "PieChart - Part-to-whole circular segments. Props: data, valueKey, nameKey, title. Best for 3-5 categories.",
    PIE_CHART_V2: "PieChartV2 - Enhanced pie with better labeling. Props: chartData{data}, title. Modern styling.",
    RADAR_CHART: "RadarChart - Multi-axis spider/web chart. Props: data, angleKey, valueKey, radarName, title. Compare 3-8 dimensions.",
    RADAR_CHART_V2: "RadarChartV2 - Enhanced radar with multiple series. Props: chartData{data,series}, title. Compare multiple items across dimensions.",
    SINGLE_STACKED_BAR: "SingleStackedBarChart - Horizontal stacked bar. Props: chartData{data}. Good for breakdown of single metric.",
    
    // Thesys Layout Components
    CARD: "Card - Container with border and shadow. Children: CardHeader, content blocks. Main building block.",
    CARD_HEADER: "CardHeader - Card title/subtitle section. Props: title, subtitle. Styled with gradient background.",
    TABS: "Tabs - Tabbed interface. Children: array with {value, trigger:{text, icon}, content:[components]}. Grid layout for 2-4 tabs.",
    ACCORDION: "Accordion - Collapsible sections. Children: array with {value, trigger:{text, icon}, content:[components]}. Good for FAQs, details.",
    SECTION_BLOCK: "SectionBlock - Multiple accordion sections. Props: sections[{value, trigger, content}]. Organize long content.",
    
    // Thesys Content Components
    TEXT_CONTENT: "TextContent - Markdown formatted text. Props: textMarkdown. Full prose styling support.",
    MINI_CARD_BLOCK: "MiniCardBlock - Grid of small cards. Children: MiniCard components. Responsive 1-3 column layout.",
    MINI_CARD: "MiniCard - Small stat/info card. Props: title, text, value, icon:{name}. Compact info display.",
    TAG_BLOCK: "TagBlock - Tag/badge collection. Children: array with {text, iconName}. Tech stack, features list.",
    LIST: "List - Styled list items. Props: items[{title, subtitle, iconName}]. Better than bullet points.",
    PROFILE_TILE: "ProfileTile - Person/entity display. Props: title, label, child:{props:{name}}. Team members, vendors.",
    STATS: "Stats - Large number display. Props: number, label. Right-aligned KPI display.",
    CALLOUT: "Callout - Alert/info banner. Props: title, description, variant:'info'|'destructive'. Important notices.",
    CALLOUT_V2: "CalloutV2 - Enhanced callout. Props: title, description, variant. Same as Callout with better styling.",
    INLINE_HEADER: "InlineHeader - Section heading. Props: heading. Simple h3 divider between content sections.",
    
    // Usage Examples
    THESYS_EXAMPLE_COMPARISON: "Example: Use BarChartV2(grouped) + RadarChartV2 + Tabs for comparison reports",
    THESYS_EXAMPLE_VENDOR: "Example: Use Card + MiniCardBlock + Accordion + TextContent for vendor profiles",
    THESYS_EXAMPLE_DATA: "Example: Use AreaChart + LineChart + Stats + Callout for data analysis reports",
  };
}
