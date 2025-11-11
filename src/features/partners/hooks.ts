import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { differenceInDays } from "date-fns";
import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";

type PartnerViewRow = Tables<"partners">;
type PartnerDirectoryRow = Tables<"partner">;

export type PartnerRow = PartnerViewRow & {
  logo_url?: string | null;
  summary?: string | null;
};
export type PartnerInsert = TablesInsert<"partner">;

type PartnerWeightsRow = Tables<"partner_weights">;

export type PartnerWeights = {
  id: string | null;
  tagMatchWeight: number;
  freshnessWeight: number;
  evidenceWeight: number;
  engagementWeight: number;
  tierBoostWeight: number;
};

const DEFAULT_PARTNER_WEIGHTS: PartnerWeights = {
  id: null,
  tagMatchWeight: 0.5,
  freshnessWeight: 0.3,
  evidenceWeight: 0.15,
  engagementWeight: 0.15,
  tierBoostWeight: 0.05,
};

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
  useQuery<PartnerRow[], PostgrestError>({
    queryKey: ["partners"],
    queryFn: fetchPartners,
    staleTime: 1000 * 60,
  });

export const useCreatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation<PartnerRow, PostgrestError, TablesInsert<"partners">>({
    mutationFn: async (newPartner) => {
      const { data, error } = await supabase
        .from("partners")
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

const mapWeights = (row: PartnerWeightsRow | null | undefined): PartnerWeights => ({
  id: row?.id ?? null,
  tagMatchWeight: Number(row?.tag_match_weight ?? DEFAULT_PARTNER_WEIGHTS.tagMatchWeight),
  freshnessWeight: Number(row?.freshness_weight ?? DEFAULT_PARTNER_WEIGHTS.freshnessWeight),
  evidenceWeight: Number(row?.evidence_weight ?? DEFAULT_PARTNER_WEIGHTS.evidenceWeight),
  engagementWeight: Number(row?.engagement_weight ?? DEFAULT_PARTNER_WEIGHTS.engagementWeight),
  tierBoostWeight: Number(row?.tier_boost_weight ?? DEFAULT_PARTNER_WEIGHTS.tierBoostWeight),
});

const fetchPartnerWeights = async () => {
  const { data, error } = await supabase
    .from("partner_weights")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1);

  if (error) {
    throw error;
  }

  const row = (data ?? [])[0];
  return mapWeights(row as PartnerWeightsRow | undefined);
};

export const usePartnerWeights = () =>
  useQuery<PartnerWeights, PostgrestError>({
    queryKey: ["partnerWeights"],
    queryFn: fetchPartnerWeights,
    placeholderData: DEFAULT_PARTNER_WEIGHTS,
  });

type PartnerWeightsInput = Omit<PartnerWeights, "id"> & { id?: string | null };

export const useUpsertPartnerWeights = () => {
  const queryClient = useQueryClient();

  return useMutation<PartnerWeights, Error, PartnerWeightsInput>({
    mutationFn: async (weights) => {
      const payload = {
        tag_match_weight: weights.tagMatchWeight,
        freshness_weight: weights.freshnessWeight,
        evidence_weight: weights.evidenceWeight,
        engagement_weight: weights.engagementWeight,
        tier_boost_weight: weights.tierBoostWeight,
      };

      const hasExisting = Boolean(weights.id);
      const query = hasExisting
        ? supabase
            .from("partner_weights")
            .update(payload)
            .eq("id", weights.id as string)
            .select()
            .single()
        : supabase.from("partner_weights").insert(payload).select().single();

      const { data, error } = await query;

      if (error) {
        throw new Error(error.message);
      }

      return mapWeights(data as PartnerWeightsRow | null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partnerWeights"] });
    },
  });
};

export const AUTO_HIDE_THRESHOLD_DAYS = 180;

const shouldAutoHide = (partner: PartnerRow | undefined | null) => {
  if (!partner) {
    return false;
  }

  if (!partner.last_active_at) {
    return true;
  }

  const lastActive = new Date(partner.last_active_at);
  if (Number.isNaN(lastActive.getTime())) {
    return true;
  }

  return differenceInDays(new Date(), lastActive) > AUTO_HIDE_THRESHOLD_DAYS;
};

export const AUTO_HIDE_REASON = "Auto-hidden due to inactivity over 180 days";

type UpdatePartnerVariables = {
  id: string;
  updates: Partial<PartnerRow>;
  overrideRules?: boolean;
};

export type UpdatePartnerResult = {
  partner: PartnerRow;
  autoHiddenEnforced: boolean;
};

export const useUpdatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation<UpdatePartnerResult, Error, UpdatePartnerVariables>({
    mutationFn: async ({ id, updates, overrideRules }) => {
      const cachedPartners = queryClient.getQueryData<PartnerRow[]>(["partners"]) ?? [];
      let existing = cachedPartners.find((partner) => partner.id === id);

      if (!existing) {
        const { data, error } = await supabase.from("partners").select("*").eq("id", id).single();
        if (error) {
          throw new Error(error.message);
        }
        existing = data as PartnerRow;
      }

      if (updates.sponsored === true && !existing.sponsored) {
        const otherSponsored = cachedPartners.filter(
          (partner) => partner.id !== id && partner.sponsored,
        );

        if (otherSponsored.length >= 2) {
          throw new Error("Only two partners can be marked as sponsored at a time.");
        }
      }

      let autoHiddenEnforced = false;
      let payload = { ...updates };

      if (!overrideRules && updates.hidden === false && shouldAutoHide(existing)) {
        payload = {
          hidden: true,
          hidden_reason: AUTO_HIDE_REASON,
          manual_veto_required: true,
        };
        autoHiddenEnforced = true;
      }

      const { data, error } = await supabase
        .from("partners")
        .update(payload)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        throw new Error(error.message);
      }

      return {
        partner: data as PartnerRow,
        autoHiddenEnforced,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
  });
};

export const useDeletePartner = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (partnerId) => {
      // First, get partner to check for logo
      const { data: partner } = await supabase
        .from("partners")
        .select("logo_url")
        .eq("id", partnerId)
        .single();

      // Delete logo from storage if exists
      if (partner?.logo_url) {
        const urlParts = partner.logo_url.split("/");
        const fileName = urlParts[urlParts.length - 1];
        const path = `partners/${fileName}`;
        
        await supabase.storage
          .from("partner-logos")
          .remove([path]);
      }

      // Delete partner record
      const { error } = await supabase
        .from("partners")
        .delete()
        .eq("id", partnerId);

      if (error) {
        throw new Error(error.message);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["partners"] });
    },
  });
};
