import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type AnalyticsEventRow = Tables<"analytics_event">;
type ProfileRow = Pick<
  Tables<"profiles">,
  "id" | "email" | "first_name" | "last_name"
>;

export interface AnalyticsEventWithProfile extends AnalyticsEventRow {
  profile?: ProfileRow | null;
}

const fetchAnalyticsEvents = async (): Promise<AnalyticsEventWithProfile[]> => {
  const { data, error } = await supabase
    .from("analytics_event")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw error;
  }

  const events = (data ?? []) as AnalyticsEventRow[];
  const uniqueUserIds = Array.from(
    new Set(events.map((event) => event.user_id).filter(Boolean)),
  );

  if (uniqueUserIds.length === 0) {
    return events;
  }

  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, email, first_name, last_name")
    .in("id", uniqueUserIds);

  if (profilesError) {
    throw profilesError;
  }

  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  return events.map((event) => ({
    ...event,
    profile: profilesById.get(event.user_id) ?? null,
  }));
};

export const useAnalyticsEvents = () =>
  useQuery<AnalyticsEventWithProfile[], Error>({
    queryKey: ["analytics-events"],
    queryFn: fetchAnalyticsEvents,
    staleTime: 1000 * 30,
  });
