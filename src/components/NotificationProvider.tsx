import React, { useEffect, useState } from 'react';
import { useMonitorNotifications } from '@/hooks/useMonitorNotifications';
import { useDataBuilderNotifications } from '@/hooks/useDataBuilderNotifications';
import { supabase } from '@/integrations/supabase/client';

interface NotificationProviderProps {
  children: React.ReactNode;
}

export const NotificationProvider = ({ children }: NotificationProviderProps) => {
  const [userId, setUserId] = useState<string | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserId(user?.id);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useMonitorNotifications(userId);
  useDataBuilderNotifications(userId);

  return <>{children}</>;
};
