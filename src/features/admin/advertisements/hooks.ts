import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AdvertisementRow = {
  id: string;
  name: string;
  placement: string | null;
  status: string | null;
  starts_at: string | null;
  ends_at: string | null;
  budget: number | null;
  spend: number | null;
  impressions: number | null;
  clicks: number | null;
  created_at: string | null;
  updated_at: string | null;
};

const fetchAdvertisements = async () => {
  const { data, error } = await supabase
    .from("advertisements" as any)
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

  return useMutation<void, PostgrestError, { id: string; status: string }>(
    async ({ id, status }) => {
      const { error } = await supabase
        .from("advertisements" as any)
        .update({ status })
        .eq("id", id);

      if (error) {
        throw error;
      }
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["advertisements"] });
      },
    },
  );
};
