import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export type ReportAuditAction = 
  | 'created'
  | 'updated'
  | 'shared'
  | 'unshared'
  | 'deleted'
  | 'regenerated'
  | 'viewed'
  | 'exported'
  | 'privacy_changed';

interface LogAuditParams {
  reportId: string;
  reportSlug: string;
  action: ReportAuditAction;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
}

export function useReportAudit() {
  const { toast } = useToast();

  const logAudit = async ({
    reportId,
    reportSlug,
    action,
    changes = {},
    metadata = {},
  }: LogAuditParams): Promise<boolean> => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.warn('[Audit] No user found, skipping audit log');
        return false;
      }

      // Call the database function to log the action
      const { error } = await (supabase.rpc as any)('log_report_action', {
        _report_id: reportId,
        _report_slug: reportSlug,
        _user_id: user.id,
        _action: action,
        _changes: changes,
        _metadata: {
          ...metadata,
          timestamp: new Date().toISOString(),
        },
      });

      if (error) {
        console.error('[Audit] Failed to log action:', error);
        return false;
      }

      console.log(`[Audit] Logged action: ${action} for report ${reportSlug}`);
      return true;
    } catch (error) {
      console.error('[Audit] Exception logging action:', error);
      return false;
    }
  };

  const logCreated = (reportId: string, reportSlug: string, reportType?: string) => 
    logAudit({
      reportId,
      reportSlug,
      action: 'created',
      metadata: { report_type: reportType },
    });

  const logShared = (reportId: string, reportSlug: string) =>
    logAudit({
      reportId,
      reportSlug,
      action: 'shared',
      changes: { is_public: true, shared_at: new Date().toISOString() },
    });

  const logUnshared = (reportId: string, reportSlug: string) =>
    logAudit({
      reportId,
      reportSlug,
      action: 'unshared',
      changes: { is_public: false },
    });

  const logDeleted = (reportId: string, reportSlug: string) =>
    logAudit({
      reportId,
      reportSlug,
      action: 'deleted',
    });

  const logRegenerated = (reportId: string, reportSlug: string, generationCount: number) =>
    logAudit({
      reportId,
      reportSlug,
      action: 'regenerated',
      metadata: { generation_count: generationCount },
    });

  const logPrivacyChanged = (
    reportId: string, 
    reportSlug: string, 
    oldValue: boolean, 
    newValue: boolean
  ) =>
    logAudit({
      reportId,
      reportSlug,
      action: 'privacy_changed',
      changes: {
        is_public: { from: oldValue, to: newValue },
      },
    });

  return {
    logAudit,
    logCreated,
    logShared,
    logUnshared,
    logDeleted,
    logRegenerated,
    logPrivacyChanged,
  };
}
