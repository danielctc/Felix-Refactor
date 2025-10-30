import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type PartnerRow = Tables<"partners">;

const fetchPartners = async () => {
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as PartnerRow[];
};

export const usePartners = () =>
  useQuery<PartnerRow[], Error>({
    queryKey: ["partners"],
    queryFn: fetchPartners,
    staleTime: 1000 * 60,
  });
