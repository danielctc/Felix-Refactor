import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { WizardTemplate } from "./useWizardTemplates";

export const useWizardFavorites = () => {
  const queryClient = useQueryClient();

  const { data: favorites = [], isLoading } = useQuery({
    queryKey: ["wizardFavorites"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("user_wizard_interactions")
        .select(`
          wizard_id,
          custom_wizards (*)
        `)
        .eq("user_id", user.id)
        .eq("is_favorite", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data?.map(item => item.custom_wizards).filter(Boolean) || []) as unknown as WizardTemplate[];
    },
  });

  const toggleFavorite = useMutation({
    mutationFn: async ({ wizardId, isFavorite }: { wizardId: string; isFavorite: boolean }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("user_wizard_interactions")
        .upsert({
          user_id: user.id,
          wizard_id: wizardId,
          is_favorite: isFavorite,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "user_id,wizard_id"
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wizardFavorites"] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to update favorite: ${error.message}`);
    },
  });

  const isFavorite = (wizardId: string) => {
    return favorites.some(fav => fav.id === wizardId);
  };

  return {
    favorites,
    isLoading,
    toggleFavorite: toggleFavorite.mutate,
    isFavorite,
  };
};

export const useRecentWizards = (limit: number = 5) => {
  return useQuery({
    queryKey: ["recentWizards", limit],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data, error } = await supabase
        .from("user_wizard_interactions")
        .select(`
          wizard_id,
          last_used_at,
          custom_wizards (*)
        `)
        .eq("user_id", user.id)
        .not("last_used_at", "is", null)
        .order("last_used_at", { ascending: false })
        .limit(limit);

      if (error) throw error;
      return (data?.map(item => item.custom_wizards).filter(Boolean) || []) as unknown as WizardTemplate[];
    },
  });
};
