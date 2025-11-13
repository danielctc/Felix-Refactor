import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ExternalLink, Clock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";

interface ReportProgress {
  slug: string;
  stage: string;
  progress: number;
  current_section: string;
  sections_complete: number;
  sections_total: number;
  charts_generated: number;
  charts_target: number;
  estimated_time_remaining: number;
  tool_calls_completed: number;
  tool_calls_total: number;
  report_title: string;
}

export function ReportsInProgress() {
  const [reports, setReports] = useState<ReportProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchProgressReports();
    
    // Subscribe to real-time updates
    const channel = supabase
      .channel('reports-progress')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'report_progress'
        },
        () => {
          fetchProgressReports();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchProgressReports = async () => {
    try {
      // Fetch progress records first
      const { data: progressData, error: progressError } = await supabase
        .from('report_progress')
        .select('*')
        .neq('stage', 'complete')
        .order('updated_at', { ascending: false })
        .limit(5);

      if (progressError) throw progressError;
      if (!progressData) {
        setReports([]);
        return;
      }

      // Fetch report titles for these slugs
      const slugs = progressData.map(p => p.slug);
      const { data: reportData, error: reportError } = await supabase
        .from('report')
        .select('slug, title')
        .in('slug', slugs);

      if (reportError) console.error('Error fetching report titles:', reportError);

      // Merge the data
      const progressReports = progressData.map((p: any) => ({
        slug: p.slug,
        stage: p.stage,
        progress: p.progress,
        estimated_time_remaining: p.estimated_time_remaining || 0,
        current_section: p.current_section || '',
        sections_complete: p.sections_complete || 0,
        sections_total: p.sections_total || 0,
        charts_generated: p.charts_generated || 0,
        charts_target: p.charts_target || 0,
        tool_calls_completed: p.tool_calls_completed || 0,
        tool_calls_total: p.tool_calls_total || 0,
        report_title: reportData?.find(r => r.slug === p.slug)?.title || "Untitled Report",
      }));

      setReports(progressReports);
    } catch (error) {
      console.error('Error fetching progress reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStageLabel = (stage: string) => {
    const labels: Record<string, string> = {
      'initializing': 'Starting',
      'enriching': 'Enriching Context',
      'generating': 'Generating Content',
      'formatting': 'Formatting',
      'finalizing': 'Finalizing'
    };
    return labels[stage] || stage;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reports in Progress</CardTitle>
          <CardDescription>Your currently generating reports</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (reports.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reports in Progress</CardTitle>
          <CardDescription>Your currently generating reports</CardDescription>
        </CardHeader>
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          No reports currently generating
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          Reports in Progress
        </CardTitle>
        <CardDescription>
          {reports.length} {reports.length === 1 ? 'report' : 'reports'} currently generating
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {reports.map((report) => (
          <div className="space-y-2 rounded-lg border p-4 hover:bg-accent/50 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium truncate">
                  {report.report_title}
                </h4>
                <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Just now
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate(`/d/${report.slug}`)}
                className="shrink-0"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <Badge variant="secondary" className="text-xs">
                  {getStageLabel(report.stage)}
                </Badge>
                <span className="font-medium">{report.progress}%</span>
              </div>
              <Progress value={report.progress} className="h-2" />
              {report.current_section && (
                <p className="text-xs text-muted-foreground truncate">
                  {report.current_section}
                </p>
              )}
            </div>

            {report.estimated_time_remaining !== null && report.estimated_time_remaining > 0 && (
              <div className="text-xs text-muted-foreground">
                Est. {Math.ceil(report.estimated_time_remaining / 60)} min remaining
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
