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

  // Adjust colors based on current theme mode - respect user's theme preference
  const cssVars = {
    '--primary': theme.primary,
    '--primary-foreground': '0 0% 100%',
    '--secondary': isDark ? '217 33% 22%' : theme.secondary,
    '--secondary-foreground': isDark ? '210 40% 98%' : '222 47% 11%',
    '--accent': isDark ? '280 65% 60%' : theme.accent,
    '--accent-foreground': '0 0% 100%',
    '--background': isDark ? '222 47% 11%' : '0 0% 100%',
    '--foreground': isDark ? '210 40% 98%' : '222 47% 11%',
    '--muted': isDark ? '217 33% 22%' : '210 40% 96%',
    '--muted-foreground': isDark ? '215 20% 65%' : '215 16% 47%',
    '--card': isDark ? '217 33% 17%' : '0 0% 100%',
    '--card-foreground': isDark ? '210 40% 98%' : '222 47% 11%',
    '--popover': isDark ? '217 33% 17%' : '0 0% 100%',
    '--popover-foreground': isDark ? '210 40% 98%' : '222 47% 11%',
    '--border': isDark ? '217 33% 22%' : '214 32% 91%',
    '--input': isDark ? '217 33% 22%' : '214 32% 91%',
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
