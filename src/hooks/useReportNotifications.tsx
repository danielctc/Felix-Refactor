import { useEffect, useRef, useState } from "react";
import { ReportProgressTracker } from "@/components/ReportProgressTracker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useBrowserNotifications } from "./useBrowserNotifications";

interface UseReportNotificationsProps {
  reportSlug?: string;
  processingStatus?: string | null;
  reportTitle?: string | null;
}

export function useReportNotifications({
  reportSlug,
  processingStatus,
  reportTitle,
}: UseReportNotificationsProps) {
  const previousStatusRef = useRef<string | null>(null);
  const notificationShownRef = useRef(false);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [showManualClose, setShowManualClose] = useState(false);
  const { showNotification } = useBrowserNotifications();

  // Timer for modal timeout
  useEffect(() => {
    if (!showProgressModal) {
      setTimeElapsed(0);
      setShowManualClose(false);
      return;
    }

    const interval = setInterval(() => {
      setTimeElapsed((prev) => {
        const newTime = prev + 1;
        if (newTime > 30) setShowManualClose(true);
        if (newTime > 300) {
          // Force close after 5 minutes
          setShowProgressModal(false);
        }
        return newTime;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showProgressModal]);

  // Show progress modal when report is processing
  useEffect(() => {
    console.log('[ReportNotifications] Processing status changed:', processingStatus);
    
    if (processingStatus === "completed" || processingStatus === null || processingStatus === "failed") {
      console.log('[ReportNotifications] Status changed to completed/null/failed, closing modal');
      setShowProgressModal(false);
      setTimeElapsed(0);
      setShowManualClose(false);
    } else if (processingStatus === "processing" && reportSlug) {
      console.log('[ReportNotifications] Status changed to processing, showing modal');
      setShowProgressModal(true);
    }
  }, [processingStatus, reportSlug]);
  
  // Safety: auto-close modal after 20 minutes even if status didn't update
  useEffect(() => {
    if (!showProgressModal) return;
    
    console.log('[ReportNotifications] Starting safety timeout (20 minutes)');
    const safetyTimeout = setTimeout(() => {
      console.warn('[ReportNotifications] Safety timeout reached, force-closing modal');
      setShowProgressModal(false);
    }, 1200000); // 20 minutes
    
    return () => clearTimeout(safetyTimeout);
  }, [showProgressModal]);

  useEffect(() => {
    // Don't show notification if we haven't seen a processing status yet
    if (!previousStatusRef.current) {
      previousStatusRef.current = processingStatus || null;
      return;
    }

    // Check if status changed from processing to completed
    const wasProcessing = previousStatusRef.current === "processing";
    const isNowCompleted = processingStatus === "completed" || processingStatus === null;
    
    if (wasProcessing && isNowCompleted && !notificationShownRef.current && reportSlug) {
      // Browser notification
      showNotification({
        title: "Report Ready! 📊",
        body: `Your ${reportTitle || "report"} has been generated and is ready to view.`,
        onClick: () => {
          const win = globalThis as any;
          if (win.window) {
            win.window.location.href = `/d/${reportSlug}`;
          }
        }
      });

      // Email notification
      (async () => {
        try {
          const { data: { user } } = await supabase.auth.getUser();
          const win = globalThis as any;
          if (user?.email && win.window) {
            await supabase.functions.invoke('send-email', {
              body: {
                templateKey: 'report_completed',
                recipientEmail: user.email,
                variables: {
                  reportTitle: reportTitle || 'Your report',
                  userName: user.email.split('@')[0],
                  reportUrl: `${win.window.location.origin}/d/${reportSlug}`
                }
              }
            });
          }
        } catch (error) {
          console.error('Failed to send report completion email:', error);
        }
      })();

      notificationShownRef.current = true;
    }

    // Update the previous status
    previousStatusRef.current = processingStatus || null;
  }, [processingStatus, reportSlug, reportTitle, showNotification]);

  // Reset notification flag when slug changes (new report)
  useEffect(() => {
    notificationShownRef.current = false;
    previousStatusRef.current = null;
  }, [reportSlug]);

  const ProgressModal = reportSlug && showProgressModal ? (
    <Dialog open={showProgressModal} onOpenChange={setShowProgressModal}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Generating {reportTitle || "Report"}</DialogTitle>
        </DialogHeader>
        <div className="mb-4 rounded-lg bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">
            💡 Feel free to close this and continue working. We'll notify you by browser notification and email when your report is ready!
          </p>
        </div>
        <ReportProgressTracker 
          reportSlug={reportSlug}
          onComplete={() => {
            setShowProgressModal(false);
            notificationShownRef.current = true;
          }}
        />
        <div className="mt-4 flex flex-col gap-2 border-t pt-4">
          <Button
            variant="outline"
            onClick={() => setShowProgressModal(false)}
            className="w-full"
          >
            Continue Working - I'll Check Back Later
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  ) : null;

  return { ProgressModal };
}
