import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface QueueStatistics {
  total_queued: number;
  total_processing: number;
  total_completed_today: number;
  total_failed_today: number;
  avg_processing_time_seconds: number | null;
  avg_wait_time_seconds: number | null;
}

export interface QueueEntry {
  id: string;
  slug: string;
  user_id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  priority: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  retry_count: number;
  processing_time_seconds: number | null;
}

export function useQueueStatistics() {
  return useQuery({
    queryKey: ['queue-statistics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('get_queue_statistics');

      if (error) throw error;
      
      return data?.[0] as QueueStatistics;
    },
    refetchInterval: 5000, // Refetch every 5 seconds
  });
}

export function useQueueEntries(status?: string) {
  return useQuery({
    queryKey: ['queue-entries', status],
    queryFn: async () => {
      let query = supabase
        .from('report_generation_queue')
        .select('*')
        .order('priority', { ascending: false })
        .order('created_at', { ascending: true });

      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      return data as QueueEntry[];
    },
    refetchInterval: 3000, // Refetch every 3 seconds
  });
}

export function useUserQueuePosition(userId?: string) {
  return useQuery({
    queryKey: ['queue-position', userId],
    queryFn: async () => {
      if (!userId) return null;

      const { data: userEntry, error: userError } = await supabase
        .from('report_generation_queue')
        .select('id, priority, created_at')
        .eq('user_id', userId)
        .eq('status', 'queued')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (userError || !userEntry) return null;

      // Count how many entries are ahead in queue
      const { count, error: countError } = await supabase
        .from('report_generation_queue')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'queued')
        .or(`priority.gt.${userEntry.priority},and(priority.eq.${userEntry.priority},created_at.lt.${userEntry.created_at})`);

      if (countError) throw countError;

      return {
        position: (count || 0) + 1,
        estimatedMinutes: Math.ceil(((count || 0) + 1) * 7 / 3), // Assuming 7 min avg, 3 concurrent
      };
    },
    enabled: !!userId,
    refetchInterval: 5000,
  });
}
