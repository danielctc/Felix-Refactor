import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Enums, Tables } from "@/integrations/supabase/types";

export type AdvertisementRow = Tables<"advertisements">;
export type AdvertisementStatus = Enums<"advertisement_status">;

const fetchAdvertisements = async () => {
  const { data, error } = await supabase
    .from("advertisements")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as AdvertisementRow[];
};

export const useAdvertisements = () =>
  useQuery<AdvertisementRow[], PostgrestError>({
    queryKey: ["advertisements"],
    queryFn: fetchAdvertisements,
    staleTime: 1000 * 30,
  });

export const useUpdateAdvertisementStatus = () => {
  const queryClient = useQueryClient();

  return useMutation<void, PostgrestError, { id: string; status: AdvertisementStatus }>({
    mutationFn: async ({ id, status }) => {
      const { error } = await supabase
        .from("advertisements")
        .update({ status })
        .eq("id", id);

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["advertisements"] });
    },
  });
};
