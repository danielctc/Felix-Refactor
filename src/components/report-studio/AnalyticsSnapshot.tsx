import { TrendingUp, FileText, Search, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useReports } from "@/features/reports/hooks";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AnalyticsSnapshotProps {
  className?: string;
}

export function AnalyticsSnapshot({ className }: AnalyticsSnapshotProps) {
  const { data: reports = [] } = useReports();
  
  // Calculate simple metrics
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const reportsThisMonth = reports.filter(r => {
    if (!r.created_at) return false;
    const created = new Date(r.created_at);
    return created.getMonth() === thisMonth && created.getFullYear() === thisYear;
  }).length;

  // Find most popular report type
  const typeCounts = reports.reduce((acc, report) => {
    const type = report.report_type || 'unknown';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const mostPopularType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <Card className={cn("flex flex-col justify-between p-6 border bg-gradient-to-br from-primary/5 via-background to-accent/5", className)}>
      <div className="space-y-3">
        <Badge variant="outline" className="border-primary/40 text-primary">
          Analytics
        </Badge>
        <h3 className="text-xl font-semibold tracking-tight">Report Insights</h3>
        <p className="text-sm text-muted-foreground">
          Track your workspace activity and report generation trends
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <TrendingUp className="h-3 w-3" />
            <span>This Month</span>
          </div>
          <div className="text-2xl font-bold">{reportsThisMonth}</div>
          <div className="text-xs text-muted-foreground">reports created</div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <FileText className="h-3 w-3" />
            <span>Top Type</span>
          </div>
          <div className="text-lg font-semibold capitalize">
            {mostPopularType?.[0] || 'N/A'}
          </div>
          <div className="text-xs text-muted-foreground">
            {mostPopularType?.[1] || 0} reports
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-border/50">
        <Button variant="ghost" size="sm" className="w-full justify-between group" asChild>
          <Link to="/reports">
            <span className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              View All Reports
            </span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </Button>
      </div>
    </Card>
  );
}
