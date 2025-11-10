import { formatDistanceToNow } from "date-fns";
import { Award, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { useReports, type ReportRow } from "./hooks";
import { useReportActions } from "./useReportActions";
import { getReportTypeIdentity } from "@/features/report-types/visual-identity";
import { useTheme } from "next-themes";
import { useReportTypeAsset } from "@/features/report-types/hooks";
import { ThemedSkeleton } from "@/components/report-studio/ThemedSkeleton";
import { cn } from "@/lib/utils";
const getPreviewGradient = (slug: string, index: number) => {
  const PREVIEW_GRADIENTS = ["linear-gradient(135deg, hsl(var(--primary) / 0.25) 0%, hsl(var(--chart-2) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--chart-3) / 0.25) 0%, hsl(var(--chart-5) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--chart-4) / 0.25) 0%, hsl(var(--accent) / 0.25) 100%)", "linear-gradient(135deg, hsl(var(--secondary) / 0.25) 0%, hsl(var(--primary) / 0.35) 100%)"];
  if (slug.length === 0) {
    return PREVIEW_GRADIENTS[index % PREVIEW_GRADIENTS.length];
  }
  const charCode = slug.charCodeAt(0) + index;
  return PREVIEW_GRADIENTS[charCode % PREVIEW_GRADIENTS.length];
};
const getSummary = (report: ReportRow) => {
  if (report.summary) return report.summary;
  const content = report.content;
  if (content && typeof content === "object") {
    const summary = (content as Record<string, unknown>).summary;
    if (typeof summary === "string") {
      return summary;
    }
  }
  return "No summary available.";
};
interface FeaturedReportsProps {
  type: "analyst_pick" | "community_pick";
  title: string;
  icon: React.ReactNode;
  limit?: number;
  className?: string;
}
export const FeaturedReports = ({
  type,
  title,
  icon,
  limit = 3,
  className,
}: FeaturedReportsProps) => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const {
    data: reports = [],
    isPending
  } = useReports();
  const {
    openInCanvas,
    isOpeningReport
  } = useReportActions();
  const featuredReports = reports.filter(report => (report as any).featured_type === type).slice(0, limit);
  const handleOpen = async (report: ReportRow) => {
    try {
      await openInCanvas(report);
      navigate(`/d/${report.slug}`);
    } catch (err) {
      console.error("Failed to open report", err);
      toast({
        title: "Unable to open report",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
        variant: "destructive"
      });
    }
  };
  if (isPending) {
    return (
      <section className={cn("space-y-4", className)}>
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: limit }).map((_, index) => (
            <ThemedSkeleton 
              key={index} 
              reportType="technology" 
              variant="card"
              className="h-64 animate-fade-in"
              style={{ animationDelay: `${index * 100}ms`, animationFillMode: 'both' } as React.CSSProperties}
            />
          ))}
        </div>
      </section>
    );
  }
  if (featuredReports.length === 0) {
    return null;
  }
  return (
    <section className={cn("space-y-4", className)}>
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {featuredReports.map((report, index) => {
          // Extract report type from slug (e.g., "vendor-ipfabric-..." -> "vendor")
          const reportType = report.slug?.split("-")[0] || "technology";
          const identity = getReportTypeIdentity(reportType);
          const colors = isDark ? identity.colors.dark : identity.colors.light;
          const Icon = identity.icon;
          
          const updatedAt = report.updated_at ?? report.created_at ?? null;
          const updatedLabel = updatedAt ? formatDistanceToNow(new Date(updatedAt), {
            addSuffix: true
          }) : "unknown";
          const summary = getSummary(report);
          const isAnalystPick = type === "analyst_pick";
          
          return (
            <Card 
              key={report.id} 
              className="group relative h-full overflow-hidden border-border/60 bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer animate-fade-in" 
              style={{ 
                animationDelay: `${index * 100}ms`,
                animationFillMode: 'both'
              }}
              onClick={() => handleOpen(report)}
            >
              <div 
                className="relative h-32 w-full overflow-hidden"
                style={{
                  background: isDark ? identity.gradients.dark.card : identity.gradients.light.card,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-background/5 via-transparent to-background/20" />
                
                {/* Report Type Icon */}
                <div className="absolute left-4 top-4">
                  <div 
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: `hsl(${colors.primary} / 0.2)`,
                    }}
                  >
                    <Icon className="w-5 h-5" style={{ color: `hsl(${colors.primary})` }} />
                  </div>
                </div>

                {/* Featured badge in top right */}
                <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow-lg">
                  {isAnalystPick ? (
                    <>
                      <Award className="h-3 w-3" />
                      Analyst Pick
                    </>
                  ) : (
                    <>
                      <Users className="h-3 w-3" />
                      Community Pick
                    </>
                  )}
                </span>

                {/* Slug at bottom */}
                <div className="absolute bottom-3 left-4">
                  <p className="text-sm font-mono font-medium text-foreground/90 bg-background/50 backdrop-blur-sm px-2 py-1 rounded">
                    {report.slug}
                  </p>
                </div>
              </div>

              <CardContent className="space-y-3 p-4">
                {report.title && (
                  <h3 className="line-clamp-2 text-base font-semibold leading-snug">
                    {report.title}
                  </h3>
                )}
                <p className="line-clamp-3 text-sm text-muted-foreground">{summary}</p>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <Badge 
                    variant="outline" 
                    className="text-xs"
                    style={{
                      borderColor: `hsl(${colors.primary})`,
                      color: `hsl(${colors.primary})`,
                    }}
                  >
                    {identity.name}
                  </Badge>
                  <Button 
                    size="sm" 
                    variant="secondary" 
                    className="hover-scale"
                    onClick={e => {
                      e.stopPropagation();
                      handleOpen(report);
                    }} 
                    disabled={isOpeningReport(report.id)}
                  >
                    {isOpeningReport(report.id) ? "Opening..." : "Open"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
};