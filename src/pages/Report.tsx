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

export default function Report() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  // Fetch the report
  const { data: report, isLoading, error } = useQuery({
    queryKey: ["report", slug],
    queryFn: async () => {
      if (!slug) throw new Error("No slug provided");
      
      const { data, error } = await supabase
        .from("report")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("Report not found");
      
      return data as ReportRow;
    },
    enabled: !!slug,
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

  return (
    <DashboardLayout>
      <DashboardPage
        title={report.title || report.slug}
        description={`Report generated on ${new Date(report.created_at).toLocaleDateString()}`}
        actions={
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => navigate("/reports")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            {isOwner && <ReportShareDialog report={report} />}
            <Button
              onClick={() => navigate(`/d/${report.slug}`)}
            >
              View Dashboard
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          {/* Report Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Report Type</div>
              <div className="font-medium">{report.report_type || "N/A"}</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Status</div>
              <div className="font-medium">{report.status || "published"}</div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Privacy</div>
              <div className="font-medium">
                {isPublic ? "Public" : "Private"}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-muted-foreground">Detail Level</div>
              <div className="font-medium capitalize">{report.detail_level || "balanced"}</div>
            </div>
          </div>

          {/* Quick Actions */}
          <Alert>
            <Share2 className="h-4 w-4" />
            <AlertDescription>
              {isOwner ? (
                <>
                  You own this report. You can make it public by clicking the share button above and toggling the privacy setting.
                </>
              ) : (
                <>
                  This is a {isPublic ? "public" : "private"} report.
                </>
              )}
            </AlertDescription>
          </Alert>

          {/* View Dashboard Button */}
          <div className="flex justify-center pt-8">
            <Button
              size="lg"
              onClick={() => navigate(`/d/${report.slug}`)}
            >
              View Full Dashboard Report
            </Button>
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
