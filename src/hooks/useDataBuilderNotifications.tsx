import { useEffect } from 'react';
import { useBrowserNotifications } from './useBrowserNotifications';
import { supabase } from '@/integrations/supabase/client';

export const useDataBuilderNotifications = (userId: string | undefined) => {
  const { showNotification } = useBrowserNotifications();

  useEffect(() => {
    if (!userId) return;

    // Listen for prospect list completions
    const prospectChannel = supabase
      .channel('prospect-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'prospect_lists',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const list = payload.new as any;
          
          if (list.status === 'completed') {
            showNotification({
              title: 'Data Builder Complete! 🎯',
              body: `${list.name} is ready with ${list.result_count || 0} results`,
              onClick: () => {
                window.location.href = '/premium/prospects';
              }
            });
          } else if (list.status === 'failed') {
            showNotification({
              title: 'Data Builder Failed',
              body: `${list.name} encountered an error`,
              onClick: () => {
                window.location.href = '/premium/prospects';
              }
            });
          }
        }
      )
      .subscribe();

    // Listen for lead enrichment completions
    const enrichmentChannel = supabase
      .channel('enrichment-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'lead_enrichment_jobs',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const job = payload.new as any;
          
          if (job.status === 'completed') {
            showNotification({
              title: 'Enrichment Complete! ✨',
              body: `${job.name} - ${job.enriched_row_count || 0} records enriched`,
              onClick: () => {
                window.location.href = '/premium/prospects';
              }
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(prospectChannel);
      supabase.removeChannel(enrichmentChannel);
    };
  }, [userId, showNotification]);
};
