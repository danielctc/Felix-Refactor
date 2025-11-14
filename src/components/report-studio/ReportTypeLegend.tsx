import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";

const REPORT_TYPES = [
  { id: "technology", label: "Technology Evaluation", description: "In-depth technical analysis" },
  { id: "practice", label: "Practice Assessment", description: "Methodology and process review" },
  { id: "vendor", label: "Vendor Assessment", description: "Comprehensive vendor evaluation including cost and security analysis" },
  { id: "comparison", label: "Comparative Study", description: "Side-by-side evaluation" },
] as const;

export function ReportTypeLegend() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Card>
      <CardHeader className="space-y-2">
        <Badge variant="outline-hero" className="w-fit">
          Report Types
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3">
        {REPORT_TYPES.map(({ id, label }) => {
          const identity = getReportTypeIdentity(id);
          const Icon = identity.icon;
          const colors = isDark ? identity.colors.dark : identity.colors.light;

          return (
            <div key={id} className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{
                  background: isDark
                    ? identity.gradients.dark.card
                    : identity.gradients.light.card,
                }}
              >
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{label}</p>
                {REPORT_TYPES.find(rt => rt.id === id)?.description && (
                  <p className="text-xs text-muted-foreground">
                    {REPORT_TYPES.find(rt => rt.id === id)?.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
