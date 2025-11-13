import { useEffect, useRef, useState } from "react";
import { ReportProgressTracker } from "@/components/ReportProgressTracker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useUserQueuePosition } from "@/features/admin/queue/hooks";
import { supabase } from "@/integrations/supabase/client";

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
  const [userId, setUserId] = useState<string | undefined>();

  // Get current user ID
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id);
    };
    fetchUser();
  }, []);

  // Fetch queue position if report is processing
  const { data: queuePosition } = useUserQueuePosition(userId);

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
    // Request notification permission on mount
    // @ts-ignore - Notification API is available in browser
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      // @ts-ignore
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    // Only proceed if we have notification support and permission
    // @ts-ignore - Notification API is available in browser
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }

    // Don't show notification if we haven't seen a processing status yet
    if (!previousStatusRef.current) {
      previousStatusRef.current = processingStatus || null;
      return;
    }

    // Check if status changed from processing to completed and we haven't shown a notification yet
    const wasProcessing = previousStatusRef.current === "processing";
    const isNowCompleted = processingStatus === "completed" || processingStatus === null;
    
    if (wasProcessing && isNowCompleted && !notificationShownRef.current && reportSlug) {
      // Show notification
      // @ts-ignore - Notification API is available in browser
      const notification = new Notification("Report Ready! 📊", {
        body: `Your ${reportTitle || "report"} has been generated and is ready to view.`,
        icon: "/favicon.ico",
        tag: reportSlug, // Prevents duplicate notifications for the same report
        requireInteraction: false,
      });

      // Open the report when notification is clicked
      notification.onclick = () => {
        // @ts-ignore
        window?.focus();
        notification.close();
      };

      notificationShownRef.current = true;
    }

    // Update the previous status
    previousStatusRef.current = processingStatus || null;
  }, [processingStatus, reportSlug, reportTitle]);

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
            💡 Feel free to close this and continue working. We'll notify you when your report is ready!
          </p>
        </div>
        <ReportProgressTracker 
          reportSlug={reportSlug}
          queuePosition={queuePosition?.position}
          estimatedMinutes={queuePosition?.estimatedMinutes}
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
