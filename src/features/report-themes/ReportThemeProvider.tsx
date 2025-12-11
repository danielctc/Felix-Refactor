import { createContext, useContext, useEffect, useState, ReactNode, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ReportTheme, ReportThemeConfig } from "./types";
import { useToast } from "@/hooks/use-toast";

interface ReportThemeContextValue {
  theme: ReportTheme | null;
  loading: boolean;
  saving: boolean;
  hasChanges: boolean;
  updateThemeConfig: (config: Partial<ReportThemeConfig>) => void;
  saveTheme: () => Promise<void>;
  resetToDefaults: () => void;
}

const ReportThemeContext = createContext<ReportThemeContextValue | undefined>(undefined);

export function useReportTheme() {
  const context = useContext(ReportThemeContext);
  if (!context) {
    throw new Error("useReportTheme must be used within ReportThemeProvider");
  }
  return context;
}

interface ReportThemeProviderProps {
  children: ReactNode;
  adminMode?: boolean;
}

export function ReportThemeProvider({ children, adminMode = false }: ReportThemeProviderProps) {
  const [theme, setTheme] = useState<ReportTheme | null>(null);
  const [originalTheme, setOriginalTheme] = useState<ReportTheme | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  // Load font links dynamically
  useEffect(() => {
    if (theme?.theme_config) {
      const config = theme.theme_config as any;
      
      if (config.fonts?.heading?.url) {
        const headingLink = document.createElement('link');
        headingLink.rel = 'stylesheet';
        headingLink.href = config.fonts.heading.url;
        headingLink.id = 'report-heading-font';
        const existing = document.getElementById('report-heading-font');
        if (existing) existing.remove();
        document.head.appendChild(headingLink);
      }
      
      if (config.fonts?.body?.url) {
        const bodyLink = document.createElement('link');
        bodyLink.rel = 'stylesheet';
        bodyLink.href = config.fonts.body.url;
        bodyLink.id = 'report-body-font';
        const existing = document.getElementById('report-body-font');
        if (existing) existing.remove();
        document.head.appendChild(bodyLink);
      }
    }
  }, [theme]);

  useEffect(() => {
    loadTheme();
  }, [adminMode]);

  const loadTheme = async () => {
    try {
      let query = supabase
        .from("report_themes")
        .select("*");
      
      // In admin mode, load the Oxford theme regardless of active status
      // In regular mode, only load if active
      if (adminMode) {
        query = query.eq("name", "oxford-default");
      } else {
        query = query.eq("is_active", true);
      }
      
      const { data, error } = await query.maybeSingle();

      if (error) throw error;
      
      if (data) {
        setTheme(data as unknown as ReportTheme);
        setOriginalTheme(data as unknown as ReportTheme);
      }
    } catch (error) {
      console.error("Failed to load theme:", error);
    } finally {
      setLoading(false);
    }
  };

  const hasChanges = useMemo(() => {
    if (!theme || !originalTheme) return false;
    return JSON.stringify(theme.theme_config) !== JSON.stringify(originalTheme.theme_config);
  }, [theme, originalTheme]);

  const updateThemeConfig = (config: Partial<ReportThemeConfig>) => {
    if (!theme) return;
    
    setTheme({
      ...theme,
      theme_config: {
        ...theme.theme_config,
        ...config,
      },
    });
  };

  const saveTheme = async () => {
    if (!theme) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from("report_themes")
        .update({
          theme_config: theme.theme_config as any,
          updated_at: new Date().toISOString(),
        })
        .eq("id", theme.id);

      if (error) throw error;

      setOriginalTheme(theme);
      toast({
        title: "Theme saved",
        description: "Your Oxford Reports theme has been updated successfully.",
      });
    } catch (error) {
      console.error("Failed to save theme:", error);
      toast({
        title: "Save failed",
        description: "Failed to save theme changes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = () => {
    if (originalTheme) {
      setTheme(originalTheme);
    }
  };

  // Generate CSS variables from theme config
  const cssVariables = useMemo(() => {
    if (!theme) return {};

    const config = theme.theme_config as any;
    return {
      '--report-exec-summary-heading-size': config.executiveSummary?.heading?.fontSize,
      '--report-exec-summary-heading-weight': config.executiveSummary?.heading?.fontWeight,
      '--report-exec-summary-heading-color': config.executiveSummary?.heading?.color,
      '--report-exec-summary-heading-spacing': config.executiveSummary?.heading?.letterSpacing,
      '--report-exec-summary-heading-transform': config.executiveSummary?.heading?.textTransform,
      '--report-exec-summary-intro-size': config.executiveSummary?.intro?.fontSize,
      '--report-exec-summary-intro-height': config.executiveSummary?.intro?.lineHeight,
      '--report-exec-summary-intro-color': config.executiveSummary?.intro?.color,
      '--report-exec-summary-padding': config.executiveSummary?.container?.padding,
      '--report-exec-summary-radius': config.executiveSummary?.container?.borderRadius,
      '--report-exec-summary-bg': config.executiveSummary?.container?.backgroundColor,
      '--report-exec-summary-border': config.executiveSummary?.container?.borderColor,
      '--report-canvas-max-width': config.reportCanvas?.maxWidth,
      '--report-canvas-radius': config.reportCanvas?.borderRadius,
      '--report-canvas-bg': config.reportCanvas?.backgroundColor,
      '--report-canvas-padding-mobile': config.reportCanvas?.padding?.mobile,
      '--report-canvas-padding-tablet': config.reportCanvas?.padding?.tablet,
      '--report-canvas-padding-desktop': config.reportCanvas?.padding?.desktop,
      '--report-section-radius': config.reportSection?.borderRadius,
      '--report-section-bg': config.reportSection?.backgroundColor,
      '--report-section-padding': config.reportSection?.padding,
      '--report-section-gap': config.reportSection?.gap,
      '--report-section-border': config.reportSection?.borderColor,
      '--report-prose-radius': config.reportProse?.borderRadius,
      '--report-prose-bg': config.reportProse?.backgroundColor,
      '--report-prose-padding': config.reportProse?.padding,
      '--report-prose-gap': config.reportProse?.gap,
      '--report-typography-heading-size': config.typography?.sectionHeading?.fontSize,
      '--report-typography-heading-weight': config.typography?.sectionHeading?.fontWeight,
      '--report-typography-body-size': config.typography?.bodyText?.fontSize,
      '--report-typography-body-height': config.typography?.bodyText?.lineHeight,
      '--report-spacing-section-gap': config.spacing?.sectionGap,
      '--report-font-heading': config.fonts?.heading?.family || 'inherit',
      '--report-font-body': config.fonts?.body?.family || 'inherit',
    } as React.CSSProperties;
  }, [theme]);

  return (
    <ReportThemeContext.Provider
      value={{
        theme,
        loading,
        saving,
        hasChanges,
        updateThemeConfig,
        saveTheme,
        resetToDefaults,
      }}
    >
      {!adminMode && theme && (
        <div style={cssVariables} data-report-theme="applied" className="report-themed-content">
        <style>{`
            .report-themed-content h1,
            .report-themed-content h2,
            .report-themed-content h3,
            .report-themed-content h4,
            .report-themed-content h5,
            .report-themed-content h6,
            .report-themed-content .prose h1,
            .report-themed-content .prose h2,
            .report-themed-content .prose h3,
            .report-themed-content .prose h4,
            .report-themed-content .prose h5,
            .report-themed-content .prose h6 {
              font-family: var(--report-font-heading);
              font-size: var(--report-typography-heading-size, 1.5rem) !important;
              font-weight: var(--report-typography-heading-weight, 600) !important;
            }
            
            /* Bold text used as section headers (e.g., **Strategic Evolution:**) */
            .report-themed-content .prose strong,
            .report-themed-content .prose b {
              font-family: var(--report-font-heading);
              font-size: var(--report-typography-heading-size, 1.5rem) !important;
              font-weight: var(--report-typography-heading-weight, 600) !important;
              display: block;
              margin-top: 1.5rem;
              margin-bottom: 0.5rem;
            }
            
            .report-themed-content p,
            .report-themed-content span,
            .report-themed-content div:not(.report-themed-content),
            .report-themed-content li,
            .report-themed-content .prose p,
            .report-themed-content .prose li {
              font-family: var(--report-font-body);
              font-size: var(--report-typography-body-size, 1rem);
              line-height: var(--report-typography-body-height, 1.75);
            }
          `}</style>
          {children}
        </div>
      )}
      {adminMode && children}
    </ReportThemeContext.Provider>
  );
}
