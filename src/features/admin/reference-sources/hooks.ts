import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";

export interface ReferenceSource {
  id: string;
  name: string;
  domain: string;
  description: string | null;
  auto_include: boolean;
  priority: number;
  tags: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useReferenceSources() {
  return useQuery({
    queryKey: ["reference-sources"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reference_sources")
        .select("*")
        .order("priority", { ascending: false })
        .order("name");

      if (error) throw error;
      return data as ReferenceSource[];
    },
  });
}

export function useCreateReferenceSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (source: Omit<ReferenceSource, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await supabase
        .from("reference_sources")
        .insert(source)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reference-sources"] });
      toast({
        title: "Reference source added",
        description: "The reference source has been added successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add reference source",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    },
  });
}

export function useUpdateReferenceSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ReferenceSource> & { id: string }) => {
      const { data, error } = await supabase
        .from("reference_sources")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reference-sources"] });
      toast({
        title: "Reference source updated",
        description: "The reference source has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update reference source",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    },
  });
}

export function useDeleteReferenceSource() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("reference_sources")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reference-sources"] });
      toast({
        title: "Reference source deleted",
        description: "The reference source has been deleted successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete reference source",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      });
    },
  });
}
