import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AnalyticsEventRow = Tables<"analytics_event">;

const fetchAnalyticsEvents = async () => {
  const { data, error } = await supabase
    .from("analytics_event")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw error;
  }

  return (data ?? []) as AnalyticsEventRow[];
};

export const useAnalyticsEvents = () =>
  useQuery<AnalyticsEventRow[], Error>({
    queryKey: ["analytics-events"],
    queryFn: fetchAnalyticsEvents,
    staleTime: 1000 * 30,
  });
