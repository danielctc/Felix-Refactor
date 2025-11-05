import { ReactNode } from "react";
import type { C1ColorScheme } from "@/features/dashboards/c1/themes";

interface ReportThemeProviderProps {
  theme?: C1ColorScheme;
  children: ReactNode;
}

export function ReportThemeProvider({ theme, children }: ReportThemeProviderProps) {
  if (!theme) return <>{children}</>;

  const cssVars = {
    '--report-primary': theme.primary,
    '--report-secondary': theme.secondary,
    '--report-accent': theme.accent,
    '--report-background': theme.background,
    '--report-foreground': theme.foreground,
    '--report-muted': theme.muted,
    '--report-success': theme.success,
    '--report-warning': theme.warning,
    '--report-danger': theme.danger,
    ...(theme.chartColors ? theme.chartColors.reduce((acc, color, idx) => ({
      ...acc,
      [`--report-chart-${idx + 1}`]: color
    }), {}) : {})
  } as React.CSSProperties;

  return (
    <div className="report-isolated-theme" style={cssVars}>
      {children}
    </div>
  );
}
