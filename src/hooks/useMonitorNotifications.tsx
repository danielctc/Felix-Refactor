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
        (payload) => {
          const update = payload.new as any;
          
          showNotification({
            title: `New Update: ${update.title}`,
            body: update.summary,
            onClick: () => {
              window.location.href = '/premium/monitors';
            }
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, showNotification]);
};
