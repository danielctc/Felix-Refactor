import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ReportRow = Tables<"report">;

const fetchReports = async () => {
  const { data, error } = await supabase
    .from("report")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as ReportRow[];
};

export const useReports = () =>
  useQuery<ReportRow[], Error>({
    queryKey: ["reports"],
    queryFn: fetchReports,
    staleTime: 1000 * 60,
  });
