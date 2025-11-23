import { useEffect, useRef } from 'react';
import { useBrowserNotifications } from './useBrowserNotifications';
import { supabase } from '@/integrations/supabase/client';

export const useMonitorNotifications = (userId: string | undefined) => {
  const { showNotification } = useBrowserNotifications();
  const lastCheckRef = useRef<Date>(new Date());

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('monitor-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'monitor_updates',
        },
        async (payload) => {
          const update = payload.new as any;
          
          // Browser notification
          showNotification({
            title: `New Update: ${update.title}`,
            body: update.summary,
            onClick: () => {
              window.location.href = '/premium/monitors';
            }
          });

          // Email notification
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user?.email) {
              await supabase.functions.invoke('send-email', {
                body: {
                  templateKey: 'monitor_update',
                  recipientEmail: user.email,
                  variables: {
                    updateTitle: update.title,
                    userName: user.email.split('@')[0],
                    updateSummary: update.summary,
                    updateUrl: `${window.location.origin}/premium/monitors`
                  }
                }
              });
            }
          } catch (error) {
            console.error('Failed to send monitor update email:', error);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, showNotification]);
};
