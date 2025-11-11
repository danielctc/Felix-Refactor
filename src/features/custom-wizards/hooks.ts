import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const useCustomWizards = (filters?: { practiceArea?: string; technology?: string }) => {
  return useQuery({
    queryKey: ["customWizards", filters],
    queryFn: async () => {
      let query = supabase
        .from("custom_wizards")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (filters?.practiceArea) {
        query = query.eq("practice_area", filters.practiceArea);
      }
      if (filters?.technology) {
        query = query.eq("technology", filters.technology);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useSaveCustomWizard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (wizard: any) => {
      const { data: userData } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("custom_wizards")
        .insert({
          ...wizard,
          created_by: userData.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      toast.success("Wizard saved successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to save wizard: ${error.message}`);
    },
  });
};

export const useUpdateCustomWizard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { data, error } = await supabase
        .from("custom_wizards")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      toast.success("Wizard updated successfully");
    },
  });
};

export const useDeleteCustomWizard = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (wizardId: string) => {
      const { error } = await supabase
        .from("custom_wizards")
        .delete()
        .eq("id", wizardId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      toast.success("Wizard deleted successfully");
    },
  });
};
