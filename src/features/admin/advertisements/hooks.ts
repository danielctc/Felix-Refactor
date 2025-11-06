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

type CreateAdvertisementInput = {
  title: string;
  name: string;
  placement: string;
  image_url: string;
  link_url: string;
  description: string | null;
  status: AdvertisementStatus;
  starts_at: string | null;
  ends_at: string | null;
};

export const useCreateAdvertisement = () => {
  const queryClient = useQueryClient();

  return useMutation<void, PostgrestError, CreateAdvertisementInput>({
    mutationFn: async (input) => {
      const { error } = await supabase
        .from("advertisements")
        .insert({
          title: input.title,
          name: input.name,
          placement: input.placement,
          image_url: input.image_url,
          link_url: input.link_url,
          description: input.description,
          status: input.status,
          starts_at: input.starts_at,
          ends_at: input.ends_at,
          impressions: 0,
          clicks: 0,
          spend: 0,
        });

      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["advertisements"] });
    },
  });
};
