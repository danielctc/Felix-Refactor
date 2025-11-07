import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, TrendingUp, Award, Clock } from "lucide-react";

export default function AdminQualityScores() {
  const { data: qualityScores, isLoading } = useQuery({
    queryKey: ["quality-scores"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_quality_scores")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["quality-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_quality_scores")
        .select("overall_score, completeness_score, depth_score, visualization_score");

      if (error) throw error;
      if (!data || data.length === 0) return null;

      // Scores are already 0-100
      const avgOverall = data.reduce((sum, s) => sum + (s.overall_score || 0), 0) / data.length;
      const avgCompleteness = data.reduce((sum, s) => sum + (s.completeness_score || 0), 0) / data.length;
      const avgDepth = data.reduce((sum, s) => sum + (s.depth_score || 0), 0) / data.length;
      const avgVisualization = data.reduce((sum, s) => sum + (s.visualization_score || 0), 0) / data.length;

      return {
        avgOverall,
        avgCompleteness,
        avgDepth,
        avgVisualization,
        totalReports: data.length,
      };
    },
  });

  const getScoreBadge = (score: number | null) => {
    if (!score) return <Badge variant="outline">N/A</Badge>;
    const percentage = Math.round(score);
    if (score >= 80) return <Badge className="bg-green-500">{percentage}%</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-500">{percentage}%</Badge>;
    return <Badge className="bg-red-500">{percentage}%</Badge>;
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Quality Scores"
        description="Automated quality metrics and analysis for generated reports"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Quality Scores" },
        ]}
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Award className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Avg Overall</span>
            </div>
            {stats ? (
              <div className="text-2xl font-bold">{stats.avgOverall.toFixed(1)}%</div>
            ) : (
              <Skeleton className="h-8 w-20" />
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Completeness</span>
            </div>
            {stats ? (
              <div className="text-2xl font-bold">{stats.avgCompleteness.toFixed(1)}%</div>
            ) : (
              <Skeleton className="h-8 w-20" />
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Depth Score</span>
            </div>
            {stats ? (
              <div className="text-2xl font-bold">{stats.avgDepth.toFixed(1)}%</div>
            ) : (
              <Skeleton className="h-8 w-20" />
            )}
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Total Scored</span>
            </div>
            {stats ? (
              <div className="text-2xl font-bold">{stats.totalReports}</div>
            ) : (
              <Skeleton className="h-8 w-20" />
            )}
          </Card>
        </div>

        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report</TableHead>
                <TableHead>Overall</TableHead>
                <TableHead>Completeness</TableHead>
                <TableHead>Depth</TableHead>
                <TableHead>Visualization</TableHead>
                <TableHead>Freshness</TableHead>
                <TableHead>Metrics</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : qualityScores && qualityScores.length > 0 ? (
                qualityScores.map((score) => (
                  <TableRow key={score.id}>
                    <TableCell className="font-medium max-w-xs truncate">
                      {score.report_slug}
                    </TableCell>
                    <TableCell>{getScoreBadge(score.overall_score)}</TableCell>
                    <TableCell>{getScoreBadge(score.completeness_score)}</TableCell>
                    <TableCell>{getScoreBadge(score.depth_score)}</TableCell>
                    <TableCell>{getScoreBadge(score.visualization_score)}</TableCell>
                    <TableCell>{getScoreBadge(score.freshness_score)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {score.word_count}w / {score.chart_count}c
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(score.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    No quality scores available yet
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </DashboardPage>
    </DashboardLayout>
  );
}
