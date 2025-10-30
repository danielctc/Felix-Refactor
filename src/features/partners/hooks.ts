import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

export type PartnerRow = Tables<"partner">;
export type PartnerInsert = TablesInsert<"partner">;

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

export const useCreatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation<PartnerRow, PostgrestError, PartnerInsert>({
    mutationFn: async (newPartner) => {
      const { data, error } = await supabase
        .from("partner")
        .insert(newPartner)
        .select()
        .single();

      if (error) {
        throw error;
      }

      return data as PartnerRow;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
  });
};
