import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Share2, FileDown, Loader2 } from "lucide-react";
import { ReportShareDialog } from "@/features/reports/ReportShareDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReportRow } from "@/features/reports/hooks";
import { ComparisonReportRenderer } from "@/components/report-studio/ComparisonReportRenderer";
import { SentimentSection } from "@/components/report-studio/SentimentSection";
import { AnalystOpinionBlock } from "@/components/report-studio/AnalystOpinionBlock";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Report() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isExporting, setIsExporting] = useState(false);

  // Fetch the report with timeout
  const { data: report, isLoading, error } = useQuery({
    queryKey: ["report", slug],
    queryFn: async () => {
      if (!slug) throw new Error("No slug provided");
      
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Request timeout")), 10000)
      );

      const fetchPromise = supabase
        .from("report")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      const { data, error } = await Promise.race([
        fetchPromise,
        timeoutPromise,
      ]) as any;

      if (error) throw error;
      if (!data) throw new Error("Report not found");
      
      return data as ReportRow;
    },
    enabled: !!slug,
    retry: 2,
    staleTime: 1000 * 60 * 5,
  });

  // Get current user to check access
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

  const handleExport = useCallback(async () => {
    if (!slug || !report || isExporting) return;
    
    setIsExporting(true);
    
    try {
      const { exportScreenshotPdf } = await import('@/lib/pdf-screenshot-export');
      
      const { data: { user } } = await supabase.auth.getUser();
      const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
      const userEmail = user?.email || '';
      
      const title = report.title || slug;
      const filename = `${slug}_${new Date().toISOString().split('T')[0]}.pdf`;
      
      toast({
        title: "Generating PDF...",
        description: "Capturing report content. This may take a moment.",
      });

      await exportScreenshotPdf({
        filename,
        reportTitle: title,
        userName,
        userEmail,
        contentSelector: '[data-report-content="true"], .report-content, main',
      });

      toast({
        title: "PDF downloaded",
        description: `${filename} has been saved to your downloads.`,
      });
    } catch (error) {
      console.error("Export failed:", error);
      toast({
        title: "Export failed",
        description: error instanceof Error ? error.message : "Failed to generate PDF",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  }, [slug, report, isExporting, toast]);

  // Check if user has access
  const isOwner = currentUser?.id === report?.user_id;
  const isPublic = (report as any)?.is_public;

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Loading..."
          description="Fetching report data"
        >
          <div className="space-y-4">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (error || !report) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Report Not Found"
          description="The report you're looking for doesn't exist"
        >
          <Alert>
            <AlertDescription>
              This report doesn't exist or you don't have permission to view it.
            </AlertDescription>
          </Alert>
          <Button onClick={() => navigate("/reports")} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Reports
          </Button>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  // Check access
  if (!isPublic && !isOwner) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Access Denied"
          description="You don't have permission to view this report"
        >
          <Alert>
            <AlertDescription>
              This report is private. Only the owner can view it.
            </AlertDescription>
          </Alert>
          <Button onClick={() => navigate("/reports")} className="mt-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Reports
          </Button>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  // Analyze content type
  const content = report.content as Record<string, unknown> | null;
  
  // Check for structured report (has sections array - new format with charts)
  const isStructuredReport = content && 
    (Array.isArray(content.sections) || content.reportTitle || content.executive_summary);
  
  // Check for legacy markdown report
  const isMarkdownReport = content?.raw === true && typeof content?.markdown === 'string';
  const markdownContent = isMarkdownReport ? (content?.markdown as string) : null;

  return (
    <DashboardLayout>
      <DashboardPage
        title={report.title || report.slug}
        description={`Report generated on ${new Date(report.created_at).toLocaleDateString()}`}
        actions={
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => navigate("/my-reports")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            {isOwner && <ReportShareDialog report={report} />}
            <Button
              onClick={handleExport}
              disabled={isExporting}
              style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))', color: 'white' }}
              className="hover:opacity-90 transition-opacity"
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="mr-2 h-4 w-4" />
              )}
              Export PDF
            </Button>
          </div>
        }
      >
        <div className="space-y-6" data-report-content="true">
          {/* Report Info */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Report Type</div>
              <div className="font-medium capitalize">{report.report_type || "N/A"}</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Status</div>
              <div className="font-medium capitalize">{report.status || "published"}</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Privacy</div>
              <div className="font-medium">
                {isPublic ? "Public" : "Private"}
              </div>
            </div>
          </div>

          {/* Structured Report with Charts */}
          {isStructuredReport && content && (
            <div className="space-y-8">
              {/* Use ComparisonReportRenderer for structured content */}
              <ComparisonReportRenderer data={content as any} />
              
              {/* Analyst Opinions Section */}
              {content.analyst_quotes && Array.isArray(content.analyst_quotes) && content.analyst_quotes.length > 0 && (
                <AnalystOpinionBlock 
                  quotes={content.analyst_quotes as any} 
                  title="Industry Analyst Insights"
                />
              )}
              
              {/* Sentiment Analysis Section */}
              {content.sentiment_analysis && (
                <SentimentSection data={content.sentiment_analysis as any} />
              )}
            </div>
          )}

          {/* Legacy Markdown Report */}
          {isMarkdownReport && markdownContent && !isStructuredReport && (
            <div className="prose prose-lg prose-slate dark:prose-invert max-w-none p-8 bg-card rounded-lg border shadow-sm
              prose-headings:font-semibold prose-headings:text-foreground
              prose-h1:text-3xl prose-h1:border-b prose-h1:pb-4 prose-h1:mb-6
              prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-4 prose-h2:text-primary
              prose-h3:text-xl prose-h3:mt-6 prose-h3:mb-3
              prose-p:text-muted-foreground prose-p:leading-relaxed
              prose-li:text-muted-foreground
              prose-strong:text-foreground prose-strong:font-semibold
              prose-table:border-collapse prose-table:w-full
              prose-th:bg-muted prose-th:p-3 prose-th:text-left prose-th:font-semibold prose-th:border
              prose-td:p-3 prose-td:border
              prose-hr:my-8 prose-hr:border-border
              prose-blockquote:border-l-4 prose-blockquote:border-primary prose-blockquote:pl-4 prose-blockquote:italic
              prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm
              prose-pre:bg-muted prose-pre:p-4 prose-pre:rounded-lg
            ">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {markdownContent}
              </ReactMarkdown>
            </div>
          )}

          {/* For dashboard-linked reports, show link */}
          {!isStructuredReport && !isMarkdownReport && (
            <>
              <Alert>
                <Share2 className="h-4 w-4" />
                <AlertDescription>
                  {isOwner ? (
                    <>
                      You own this report. You can make it public by clicking the share button above.
                    </>
                  ) : (
                    <>
                      This is a {isPublic ? "public" : "private"} report.
                    </>
                  )}
                </AlertDescription>
              </Alert>

              <div className="flex justify-center pt-8">
                <Button
                  size="lg"
                  onClick={() => navigate(`/d/${report.slug}`)}
                >
                  View Full Dashboard Report
                </Button>
              </div>
            </>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
