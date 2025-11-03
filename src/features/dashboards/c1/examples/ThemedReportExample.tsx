import { C1ThemeProvider, C1ThemedButton, C1ThemedCard } from "../C1ThemeProvider";
import { C1ThemeType } from "../themes";

/**
 * Example showing how to use C1 themes in AI-generated reports
 */
export function ThemedReportExample() {
  // This theme would come from your AI response
  const aiSelectedTheme: C1ThemeType = "financial";

  return (
    <C1ThemeProvider theme={aiSelectedTheme}>
      <div className="space-y-6 p-6">
        <C1ThemedCard className="p-6">
          <h2 className="text-2xl font-bold mb-4" style={{ color: "hsl(var(--c1-primary))" }}>
            Financial Overview
          </h2>
          <p className="text-sm mb-4">
            This report uses the {aiSelectedTheme} theme with custom C1 colors.
          </p>
          <div className="flex gap-2">
            <C1ThemedButton variant="primary">Primary Action</C1ThemedButton>
            <C1ThemedButton variant="secondary">Secondary</C1ThemedButton>
            <C1ThemedButton variant="accent">Accent</C1ThemedButton>
          </div>
        </C1ThemedCard>

        <C1ThemedCard className="p-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "hsl(var(--c1-success))" }} />
              <span>Success indicator</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "hsl(var(--c1-warning))" }} />
              <span>Warning indicator</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: "hsl(var(--c1-danger))" }} />
              <span>Danger indicator</span>
            </div>
          </div>
        </C1ThemedCard>
      </div>
    </C1ThemeProvider>
  );
}

/**
 * Example with custom AI-provided colors
 */
export function CustomColorReportExample() {
  // AI could provide completely custom HSL colors
  const aiCustomColors = {
    primary: "280 60% 50%",    // Purple
    accent: "160 70% 45%",     // Teal
    success: "120 65% 50%",    // Green
  };

  return (
    <C1ThemeProvider customColors={aiCustomColors}>
      <div className="space-y-6 p-6">
        <C1ThemedCard className="p-6">
          <h2 className="text-2xl font-bold mb-4" style={{ color: "hsl(var(--c1-primary))" }}>
            Custom Themed Report
          </h2>
          <p>This report uses AI-provided custom colors.</p>
        </C1ThemedCard>
      </div>
    </C1ThemeProvider>
  );
}
