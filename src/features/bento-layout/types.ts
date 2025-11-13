import type { Database } from "@/integrations/supabase/types";

export type ReportLayout = Database["public"]["Tables"]["report_layouts"]["Row"];
export type ReportLayoutComponent = Database["public"]["Tables"]["report_components"]["Row"];
export type ModelStrategy = Database["public"]["Tables"]["model_strategies"]["Row"];

export interface GridPosition {
  col_span: number;
  row_span: number;
  order: number;
}

export interface ComponentStyling {
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: string;
  padding?: string;
  shadow?: string;
}

export interface DataSource {
  report_id?: string;
  section_id?: string;
  chart_id?: string;
  table_id?: string;
  custom_query?: string;
}

export interface ComponentConfig {
  title?: string;
  description?: string;
  showTitle?: boolean;
  chartType?: string;
  colorScheme?: string;
  [key: string]: any;
}

export interface ReportBentoComponent {
  id: string;
  layout_id: string;
  component_type: ComponentType;
  component_config: ComponentConfig;
  data_source: DataSource;
  grid_position: GridPosition;
  styling: ComponentStyling;
  is_active: boolean;
}

export type ComponentType =
  | "chart"
  | "text"
  | "card"
  | "table"
  | "image"
  | "metric"
  | "divider"
  | "container";

export interface ComponentLibraryItem {
  type: ComponentType;
  label: string;
  icon: string;
  description: string;
  defaultConfig: ComponentConfig;
  defaultGridPosition: GridPosition;
}

export interface ReportLayoutTemplate {
  id: string;
  name: string;
  description: string;
  category: "executive" | "technical" | "comparison" | "custom";
  thumbnail_url?: string;
  component_count: number;
  optimal_report_types: string[];
  tags: string[];
  created_by: string;
  usage_count: number;
  is_system_template: boolean;
}
