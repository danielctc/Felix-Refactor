import { useEffect, useRef } from "react";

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
}
