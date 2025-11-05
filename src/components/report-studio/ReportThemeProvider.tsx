import { ReactNode } from "react";
import type { C1ColorScheme } from "@/features/dashboards/c1/themes";

interface ReportThemeProviderProps {
  theme?: C1ColorScheme;
  children: ReactNode;
}

export function ReportThemeProvider({ theme, children }: ReportThemeProviderProps) {
  if (!theme) return <>{children}</>;

  // Default chart colors if not provided in theme
  const defaultChartColors = [
    theme.primary,
    theme.secondary,
    theme.accent,
    theme.success,
    theme.warning
  ];

  const chartColors = theme.chartColors || defaultChartColors;

  const cssVars = {
    '--primary': theme.primary,
    '--secondary': theme.secondary,
    '--accent': theme.accent,
    '--background': theme.background,
    '--foreground': theme.foreground,
    '--muted': theme.muted,
    '--muted-foreground': theme.muted,
    '--card': theme.background,
    '--card-foreground': theme.foreground,
    '--popover': theme.background,
    '--popover-foreground': theme.foreground,
    '--border': theme.muted,
    '--input': theme.muted,
    '--success': theme.success,
    '--warning': theme.warning,
    '--destructive': theme.danger,
    '--destructive-foreground': theme.background,
    '--ring': theme.primary,
    // Chart colors
    ...chartColors.slice(0, 10).reduce((acc, color, idx) => ({
      ...acc,
      [`--chart-${idx + 1}`]: color
    }), {})
  } as React.CSSProperties;

  return (
    <div className="report-theme-wrapper" style={cssVars} data-theme="report">
      {children}
    </div>
  );
}
