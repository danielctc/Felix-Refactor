export const colorTokenNames = [
  "background",
  "foreground",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "primary",
  "primary-foreground",
  "secondary",
  "secondary-foreground",
  "muted",
  "muted-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "sidebar-background",
  "sidebar-foreground",
  "sidebar-primary",
  "sidebar-primary-foreground",
  "sidebar-accent",
  "sidebar-accent-foreground",
  "sidebar-border",
  "sidebar-ring",
  "success",
  "success-foreground",
  "warning",
  "warning-foreground",
  "info",
  "info-foreground",
] as const;

export type ColorTokenName = (typeof colorTokenNames)[number];

export type ThemeMode = "light" | "dark";

export interface DesignTokens {
  colors: Record<ThemeMode, Record<ColorTokenName, string>>;
  radii: {
    base: string;
  };
  typography: {
    fontFamilies: {
      sans: string;
      heading: string;
      mono: string;
    };
    baseFontSize: string;
    lineHeight: string;
  };
}

export type PartialDesignTokens = Partial<{
  colors: Partial<Record<ThemeMode, Partial<Record<ColorTokenName, string>>>>;
  radii: Partial<DesignTokens["radii"]>;
  typography: Partial<{
    fontFamilies: Partial<DesignTokens["typography"]["fontFamilies"]>;
    baseFontSize: string;
    lineHeight: string;
  }>;
}>;
