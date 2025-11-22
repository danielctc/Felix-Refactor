// C1 Theme definitions for AI-driven reports
// These colors can be dynamically applied to report components

export type C1ThemeType = "default" | "financial" | "security" | "performance" | "thesys" | "custom";

export interface C1ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  muted: string;
  background: string;
  foreground: string;
  chartColors?: string[];
}

// Predefined C1 themes that AI can choose from
export const C1_THEMES: Record<C1ThemeType, C1ColorScheme> = {
  default: {
    primary: "221 83% 53%",      // Blue
    secondary: "220 13% 95%",    // Light gray
    accent: "210 100% 95%",      // Light blue
    success: "142 71% 45%",      // Green
    warning: "38 92% 50%",       // Orange
    danger: "0 84% 60%",         // Red
    muted: "220 9% 46%",         // Gray
    background: "0 0% 100%",     // White
    foreground: "220 13% 13%",   // Dark gray
  },
  financial: {
    primary: "142 71% 45%",      // Green (money)
    secondary: "220 13% 95%",
    accent: "38 92% 50%",        // Gold
    success: "142 71% 45%",
    warning: "38 92% 50%",
    danger: "0 84% 60%",
    muted: "220 9% 46%",
    background: "0 0% 100%",
    foreground: "220 13% 13%",
  },
  security: {
    primary: "0 84% 60%",        // Red (alert)
    secondary: "220 13% 95%",
    accent: "38 92% 50%",        // Warning orange
    success: "142 71% 45%",
    warning: "38 92% 50%",
    danger: "0 84% 60%",
    muted: "220 9% 46%",
    background: "0 0% 100%",
    foreground: "220 13% 13%",
  },
  performance: {
    primary: "260 60% 60%",      // Purple (performance)
    secondary: "220 13% 95%",
    accent: "199 89% 48%",       // Cyan
    success: "142 71% 45%",
    warning: "38 92% 50%",
    danger: "0 84% 60%",
    muted: "220 9% 46%",
    background: "0 0% 100%",
    foreground: "220 13% 13%",
  },
  thesys: {
    primary: "217 91% 60%",       // Electric blue
    secondary: "210 40% 96%",     // Light gray (light mode friendly)
    accent: "25 95% 60%",         // Orange highlight
    background: "0 0% 100%",      // White (will adapt to theme)
    foreground: "222 47% 11%",    // Dark text (will adapt to theme)
    success: "142 71% 45%",       // Green
    warning: "38 92% 50%",        // Orange
    danger: "0 84% 60%",          // Red
    muted: "215 16% 47%",         // Muted gray
    chartColors: [
      "217 91% 60%",  // Electric blue
      "280 85% 65%",  // Purple
      "25 95% 60%",   // Orange
      "173 80% 50%",  // Cyan
      "340 85% 60%",  // Pink
      "142 71% 45%",  // Green
      "45 90% 55%",   // Yellow
    ]
  },
  custom: {
    // AI can provide custom HSL values
    primary: "221 83% 53%",
    secondary: "220 13% 95%",
    accent: "210 100% 95%",
    success: "142 71% 45%",
    warning: "38 92% 50%",
    danger: "0 84% 60%",
    muted: "220 9% 46%",
    background: "0 0% 100%",
    foreground: "220 13% 13%",
  },
};

// Generate CSS custom properties for a theme
export function generateThemeStyles(scheme: C1ColorScheme): React.CSSProperties {
  return {
    "--c1-primary": scheme.primary,
    "--c1-secondary": scheme.secondary,
    "--c1-accent": scheme.accent,
    "--c1-success": scheme.success,
    "--c1-warning": scheme.warning,
    "--c1-danger": scheme.danger,
    "--c1-muted": scheme.muted,
    "--c1-background": scheme.background,
    "--c1-foreground": scheme.foreground,
  } as React.CSSProperties;
}

// Helper to get theme by name
export function getC1Theme(themeName: C1ThemeType): C1ColorScheme {
  return C1_THEMES[themeName];
}

// Helper to parse custom colors from AI response
export function parseCustomTheme(customColors?: Partial<C1ColorScheme>): C1ColorScheme {
  return {
    ...C1_THEMES.default,
    ...customColors,
  };
}
