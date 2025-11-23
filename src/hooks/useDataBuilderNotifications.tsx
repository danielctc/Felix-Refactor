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
        async (payload) => {
          const list = payload.new as any;
          
          if (list.status === 'completed') {
            // Browser notification
            showNotification({
              title: 'Data Builder Complete! 🎯',
              body: `${list.name} is ready with ${list.result_count || 0} results`,
              onClick: () => {
                window.location.href = '/premium/prospects';
              }
            });

            // Email notification
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (user?.email) {
                await supabase.functions.invoke('send-email', {
                  body: {
                    templateKey: 'prospect_list_completed',
                    recipientEmail: user.email,
                    variables: {
                      listName: list.name,
                      userName: user.email.split('@')[0],
                      resultCount: String(list.result_count || 0),
                      listUrl: `${window.location.origin}/premium/prospects`
                    }
                  }
                });
              }
            } catch (error) {
              console.error('Failed to send prospect list email:', error);
            }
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
        async (payload) => {
          const job = payload.new as any;
          
          if (job.status === 'completed') {
            // Browser notification
            showNotification({
              title: 'Enrichment Complete! ✨',
              body: `${job.name} - ${job.enriched_row_count || 0} records enriched`,
              onClick: () => {
                window.location.href = '/premium/prospects';
              }
            });

            // Email notification
            try {
              const { data: { user } } = await supabase.auth.getUser();
              if (user?.email) {
                await supabase.functions.invoke('send-email', {
                  body: {
                    templateKey: 'enrichment_completed',
                    recipientEmail: user.email,
                    variables: {
                      jobName: job.name,
                      userName: user.email.split('@')[0],
                      enrichedCount: String(job.enriched_row_count || 0),
                      resultsUrl: `${window.location.origin}/premium/prospects`
                    }
                  }
                });
              }
            } catch (error) {
              console.error('Failed to send enrichment email:', error);
            }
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
