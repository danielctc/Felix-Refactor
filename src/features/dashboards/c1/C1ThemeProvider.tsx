import React, { createContext, useContext } from "react";
import { C1ColorScheme, C1ThemeType, generateThemeStyles, getC1Theme, parseCustomTheme } from "./themes";

interface C1ThemeContextValue {
  theme: C1ColorScheme;
  themeName: C1ThemeType;
}

const C1ThemeContext = createContext<C1ThemeContextValue | null>(null);

export function useC1Theme() {
  const context = useContext(C1ThemeContext);
  if (!context) {
    throw new Error("useC1Theme must be used within C1ThemeProvider");
  }
  return context;
}

interface C1ThemeProviderProps {
  children: React.ReactNode;
  theme?: C1ThemeType;
  customColors?: Partial<C1ColorScheme>;
  className?: string;
}

/**
 * C1ThemeProvider - Wraps report components to apply C1-specific colors
 * 
 * Usage:
 * <C1ThemeProvider theme="financial">
 *   <YourReportComponents />
 * </C1ThemeProvider>
 * 
 * Or with AI-provided custom colors:
 * <C1ThemeProvider customColors={{ primary: "142 71% 45%" }}>
 *   <YourReportComponents />
 * </C1ThemeProvider>
 */
export function C1ThemeProvider({ 
  children, 
  theme = "default", 
  customColors,
  className = ""
}: C1ThemeProviderProps) {
  const colorScheme = customColors 
    ? parseCustomTheme(customColors) 
    : getC1Theme(theme);

  const themeStyles = generateThemeStyles(colorScheme);

  const contextValue: C1ThemeContextValue = {
    theme: colorScheme,
    themeName: theme,
  };

  return (
    <C1ThemeContext.Provider value={contextValue}>
      <div 
        className={`c1-themed-report ${className}`}
        style={themeStyles}
      >
        {children}
      </div>
    </C1ThemeContext.Provider>
  );
}

// Helper component for themed cards
export function C1ThemedCard({ children, className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={`rounded-lg border bg-[hsl(var(--c1-background))] text-[hsl(var(--c1-foreground))] shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

// Helper component for themed buttons
export function C1ThemedButton({ 
  children, 
  variant = "primary",
  className = "", 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "accent" }) {
  const variantClasses = {
    primary: "bg-[hsl(var(--c1-primary))] text-white hover:opacity-90",
    secondary: "bg-[hsl(var(--c1-secondary))] text-[hsl(var(--c1-foreground))] hover:opacity-90",
    accent: "bg-[hsl(var(--c1-accent))] text-[hsl(var(--c1-foreground))] hover:opacity-90",
  };

  return (
    <button 
      className={`px-4 py-2 rounded-md font-medium transition-opacity ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
