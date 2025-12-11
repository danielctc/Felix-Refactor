import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { AlertCircle, Clock, Loader2, RefreshCw, Trash2, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { 
  useProcessingReports, 
  useDeleteFailedReport,
  useDeleteAllFailedReports,
  parseErrorCategory, 
  getUserFriendlyError, 
  isRetryableError,
  getErrorCategoryColor,
  type ProcessingReport 
} from "./useProcessingReports";

interface ProcessingReportCardProps {
  report: ProcessingReport;
  isAdmin?: boolean;
}

function ProcessingReportCard({ report, isAdmin }: ProcessingReportCardProps) {
  const navigate = useNavigate();
  const deleteReport = useDeleteFailedReport();
  const isFailed = report.processing_status === 'failed';
  const isProcessing = report.processing_status === 'processing';
  
  const errorCategory = parseErrorCategory(report.processing_error);
  const userFriendlyError = getUserFriendlyError(report.processing_error);
  const canRetry = isRetryableError(errorCategory);
  const categoryColorClass = getErrorCategoryColor(errorCategory);
  
  const title = report.c1_response?.title || 
                report.c1_response?.subject || 
                report.slug.replace(/-/g, ' ').replace(/^\w/, c => c.toUpperCase());

  const ownerInfo = isAdmin && report.owner_email ? ` (${report.owner_email})` : '';
  
  const timeAgo = report.updated_at 
    ? formatDistanceToNow(new Date(report.updated_at), { addSuffix: true })
    : 'unknown';
  
  const handleRetry = () => {
    const reportType = report.slug.split('-')[0];
    navigate(`/reports/new?retry=${report.slug}&type=${reportType}`);
  };

  const handleDelete = () => {
    deleteReport.mutate({ slug: report.slug, isAdmin: isAdmin ?? false });
  };
  
  return (
    <Card className={cn(
      "relative overflow-hidden transition-all",
      isFailed && "border-destructive/50 bg-destructive/5",
      isProcessing && "border-primary/50 bg-primary/5"
    )}>
      <div className={cn(
        "absolute top-0 left-0 right-0 h-1",
        isFailed && "bg-destructive",
        isProcessing && "bg-primary animate-pulse"
      )} />
      
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isProcessing ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary flex-shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-destructive flex-shrink-0" />
            )}
            <CardTitle className="text-sm font-medium line-clamp-1" title={title + ownerInfo}>
              {title}
              {ownerInfo && <span className="text-muted-foreground font-normal">{ownerInfo}</span>}
            </CardTitle>
          </div>
          
          <div className="flex items-center gap-1 flex-shrink-0">
            {isFailed && (
              <Badge variant="outline" className={cn("text-xs", categoryColorClass)}>
                {errorCategory}
              </Badge>
            )}
            
            {isProcessing && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary">
                <Clock className="h-3 w-3 mr-1" />
                Processing
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {isFailed && (
          <div className="flex items-start gap-2 text-sm text-muted-foreground">
            <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0 text-destructive" />
            <p className="line-clamp-2">{userFriendlyError}</p>
          </div>
        )}
        
        {isProcessing && (
          <p className="text-sm text-muted-foreground">
            Your report is being generated. This usually takes 2-5 minutes.
          </p>
        )}
        
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">{timeAgo}</span>
          
          <div className="flex items-center gap-2">
            {isFailed && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    disabled={deleteReport.isPending}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Failed Report</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete this failed report. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            
            {isFailed && canRetry && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRetry}
                className="h-7 text-xs"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Retry
              </Button>
            )}
            
            {isFailed && !canRetry && (
              <span className="text-xs text-muted-foreground">
                Contact support
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function ProcessingReportsSection() {
  const { data, isPending, isError } = useProcessingReports();
  const deleteAllFailed = useDeleteAllFailedReports();
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);

  const processingReports = data?.reports || [];
  const isAdmin = data?.isAdmin || false;
  
  if (isPending || isError || processingReports.length === 0) {
    return null;
  }
  
  const failedReports = processingReports.filter(r => r.processing_status === 'failed');
  const inProgressReports = processingReports.filter(r => r.processing_status === 'processing');

  const handleDeleteAllFailed = () => {
    const slugs = failedReports.map(r => r.slug);
    deleteAllFailed.mutate({ slugs, isAdmin });
    setShowDeleteAllDialog(false);
  };
  
  return (
    <div className="space-y-4">
      {/* Failed Reports Section - Admin Only */}
      {isAdmin && failedReports.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              <h3 className="text-sm font-medium text-destructive">
                Failed Reports ({failedReports.length})
              </h3>
            </div>
            
            {failedReports.length > 1 && (
              <AlertDialog open={showDeleteAllDialog} onOpenChange={setShowDeleteAllDialog}>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    disabled={deleteAllFailed.isPending}
                  >
                    <Trash2 className="h-3 w-3 mr-1" />
                    Delete All
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete All Failed Reports</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete all {failedReports.length} failed reports. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={handleDeleteAllFailed} 
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Delete All
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {failedReports.map((report) => (
              <ProcessingReportCard key={report.slug} report={report} isAdmin={isAdmin} />
            ))}
          </div>
        </div>
      )}
      
      {inProgressReports.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <h3 className="text-sm font-medium text-primary">
              In Progress ({inProgressReports.length})
            </h3>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {inProgressReports.map((report) => (
              <ProcessingReportCard key={report.slug} report={report} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
