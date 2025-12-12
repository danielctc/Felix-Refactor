import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Share2 } from "lucide-react";
import { ReportShareDialog } from "@/features/reports/ReportShareDialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { ReportRow } from "@/features/reports/hooks";
import { BentoReportRenderer } from "@/features/bento-layout/BentoReportRenderer";
import type { ReportBentoComponent } from "@/features/bento-layout/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Report() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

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

  // Fetch layout components if layout_id exists
  const { data: layoutComponents = [], isLoading: isLoadingLayout } = useQuery({
    queryKey: ["report-layout", (report as any)?.layout_id],
    queryFn: async () => {
      if (!(report as any)?.layout_id) return [];

      const { data, error } = await supabase
        .from("report_components" as any)
        .select("*")
        .eq("layout_id", (report as any).layout_id)
        .eq("is_active", true);

      if (error) throw error;
      return (data || []) as unknown as ReportBentoComponent[];
    },
    enabled: !!(report as any)?.layout_id,
  });

  // Get current user to check access
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      return user;
    },
  });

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

  const hasBentoLayout = !!(report as any).layout_id && layoutComponents.length > 0;
  
  // Check if this is a quick-generated markdown report
  const content = report.content as Record<string, unknown> | null;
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
            {!isMarkdownReport && (
              <Button
                onClick={() => navigate(`/d/${report.slug}`)}
              >
                View Dashboard
              </Button>
            )}
          </div>
        }
      >
        <div className="space-y-6">
          {/* Report Info */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Generation</div>
              <div className="font-medium">{isMarkdownReport ? "Quick Generate (AI)" : "Full Build"}</div>
            </div>
          </div>

          {/* Quick Generate Markdown Content */}
          {isMarkdownReport && markdownContent && (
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

          {/* For non-markdown reports, show link to dashboard */}
          {!isMarkdownReport && (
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
