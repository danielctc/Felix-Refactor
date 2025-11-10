import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";

interface ReportTypeThemeProps {
  reportType: string;
  children: React.ReactNode;
  className?: string;
}

export function ReportTypeTheme({ reportType, children, className }: ReportTypeThemeProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  
  // Extract the base type (e.g., "practice-agile" -> "practice")
  const baseType = reportType.split("-")[0];
  const identity = getReportTypeIdentity(reportType);
  const colors = isDark ? identity.colors.dark : identity.colors.light;

  return (
    <div
      className={className}
      style={{
        "--report-primary": colors.primary,
        "--report-accent": colors.accent,
        "--report-gradient": isDark
          ? identity.gradients.dark.card
          : identity.gradients.light.card,
      } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
