import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, Shield, Users, BarChart3, DollarSign, Zap } from "lucide-react";

interface ReportPreviewSkeletonProps {
  reportType?: string;
}

export function ReportPreviewSkeleton({ reportType }: ReportPreviewSkeletonProps) {
  const icons = [TrendingUp, Shield, Users, BarChart3, DollarSign, Zap];

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      {/* Hero Section Preview */}
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
        <CardHeader className="space-y-4 pb-8">
          <div className="flex items-center gap-2">
            <Skeleton className="h-6 w-32" />
            <Badge variant="outline" className="animate-pulse">
              <Skeleton className="h-4 w-16" />
            </Badge>
          </div>
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-5/6" />
        </CardHeader>
      </Card>

      {/* KPIs Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {icons.slice(0, 3).map((Icon, i) => (
          <Card key={i} className="relative overflow-hidden">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-32" />
                </div>
                <Icon className="h-8 w-8 text-muted-foreground/20" />
              </div>
            </CardContent>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/20 to-primary/40 animate-pulse" />
          </Card>
        ))}
      </div>

      {/* Content Sections Preview */}
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <TrendingUp className="h-5 w-5 text-muted-foreground/40" />
              <Skeleton className="h-6 w-48" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-10/12" />
            <div className="pt-4">
              <Skeleton className="h-64 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-muted-foreground/40" />
              <Skeleton className="h-6 w-56" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-9/12" />
            <div className="grid grid-cols-2 gap-4 pt-4">
              <Skeleton className="h-32 w-full rounded-lg" />
              <Skeleton className="h-32 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <BarChart3 className="h-5 w-5 text-muted-foreground/40" />
              <Skeleton className="h-6 w-40" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-10/12" />
            <div className="pt-4">
              <Skeleton className="h-80 w-full rounded-lg" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Footer hint */}
      <div className="text-center py-8">
        <p className="text-sm text-muted-foreground italic">
          Your comprehensive {reportType || 'report'} is being generated with detailed insights, 
          data visualisations, and actionable recommendations...
        </p>
      </div>
    </div>
  );
}