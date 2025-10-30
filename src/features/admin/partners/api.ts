import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Partner = Tables<"partners">;
export type PartnerWeightConfig = Tables<"partner_weight_config">;

export const fetchPartners = async (): Promise<Partner[]> => {
  const { data, error } = await supabase
    .from("partners")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
};

export const updatePartnerSponsored = async (
  id: string,
  sponsored: boolean
): Promise<void> => {
  const { error } = await supabase
    .from("partners")
    .update({ sponsored })
    .eq("id", id);

  if (error) {
    throw error;
  }
};

export const updatePartnerManualVeto = async (
  id: string,
  manualVetoRequired: boolean
): Promise<void> => {
  const { error } = await supabase
    .from("partners")
    .update({ manual_veto_required: manualVetoRequired })
    .eq("id", id);

  if (error) {
    throw error;
  }
};

export const fetchWeightConfig = async (): Promise<PartnerWeightConfig> => {
  const { data, error } = await supabase
    .from("partner_weight_config")
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
};

export const updateWeightConfig = async (
  input: Partial<Omit<PartnerWeightConfig, "id" | "updated_at">>
): Promise<void> => {
  const { error } = await supabase
    .from("partner_weight_config")
    .update(input)
    .eq("id", 1);

  if (error) {
    throw error;
  }
};
