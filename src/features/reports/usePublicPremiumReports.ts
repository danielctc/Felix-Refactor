import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PublicPremiumReport {
  id: string;
  title: string;
  created_at: string;
  output_data: {
    markdown?: string;
    summary?: string;
  };
}

const fetchPublicPremiumReports = async (): Promise<PublicPremiumReport[]> => {
  const { data, error } = await supabase
    .from("research_reports")
    .select("id, title, created_at, output_data")
    .eq("is_public", true)
    .order("created_at", { ascending: false })
    .limit(6);

  if (error) throw error;
  return (data ?? []) as PublicPremiumReport[];
};

export const usePublicPremiumReports = () =>
  useQuery<PublicPremiumReport[], Error>({
    queryKey: ["public-premium-reports"],
    queryFn: fetchPublicPremiumReports,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
