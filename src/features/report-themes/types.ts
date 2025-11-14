export interface StyleConfig {
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  letterSpacing?: string;
  textTransform?: string;
  lineHeight?: string;
  maxLength?: number;
  padding?: string;
  borderRadius?: string;
  backgroundColor?: string;
  borderColor?: string;
  gap?: string;
}

export interface ExecutiveSummary {
  heading: StyleConfig;
  intro: StyleConfig;
  container: StyleConfig;
}

export interface ReportCanvas {
  maxWidth: string;
  borderRadius: string;
  backgroundColor: string;
  padding: {
    mobile: string;
    tablet: string;
    desktop: string;
  };
}

export interface ReportSection {
  borderRadius: string;
  backgroundColor: string;
  padding: string;
  gap: string;
  borderColor: string;
}

export interface ReportProse {
  borderRadius: string;
  backgroundColor: string;
  padding: string;
  gap: string;
}

export interface Typography {
  sectionHeading: StyleConfig;
  bodyText: StyleConfig;
}

export interface Spacing {
  sectionGap: string;
}

export interface ReportThemeConfig {
  executiveSummary: ExecutiveSummary;
  reportCanvas: ReportCanvas;
  reportSection: ReportSection;
  reportProse: ReportProse;
  typography: Typography;
  spacing: Spacing;
}

export interface ReportTheme {
  id: string;
  name: string;
  is_active: boolean;
  theme_config: ReportThemeConfig;
  created_at: string;
  updated_at: string;
}
