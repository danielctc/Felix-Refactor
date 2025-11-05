import { ReactNode } from "react";
import { useTheme } from "next-themes";
import type { C1ColorScheme } from "@/features/dashboards/c1/themes";

interface ReportThemeProviderProps {
  theme?: C1ColorScheme;
  children: ReactNode;
}

export function ReportThemeProvider({ theme, children }: ReportThemeProviderProps) {
  const { theme: systemTheme } = useTheme();
  const isDark = systemTheme === "dark";
  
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

  // Adjust colors based on current theme mode
  const cssVars = {
    '--primary': theme.primary,
    '--primary-foreground': isDark ? '0 0% 100%' : '0 0% 100%',
    '--secondary': isDark ? '220 13% 16%' : theme.secondary,
    '--secondary-foreground': isDark ? '0 0% 95%' : '220 13% 13%',
    '--accent': isDark ? '220 13% 16%' : theme.accent,
    '--accent-foreground': isDark ? '0 0% 95%' : theme.foreground,
    '--background': isDark ? '220 13% 9%' : '0 0% 100%',
    '--foreground': isDark ? '0 0% 95%' : theme.foreground,
    '--muted': isDark ? '220 13% 16%' : theme.muted,
    '--muted-foreground': isDark ? '220 9% 65%' : theme.muted,
    '--card': isDark ? '220 13% 11%' : '0 0% 100%',
    '--card-foreground': isDark ? '0 0% 95%' : theme.foreground,
    '--popover': isDark ? '220 13% 11%' : '0 0% 100%',
    '--popover-foreground': isDark ? '0 0% 95%' : theme.foreground,
    '--border': isDark ? '220 13% 16%' : '220 13% 91%',
    '--input': isDark ? '220 13% 16%' : '220 13% 91%',
    '--success': theme.success,
    '--warning': theme.warning,
    '--destructive': theme.danger,
    '--destructive-foreground': '0 0% 100%',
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
