import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface BentoComponent {
  id: string;
  component_id: string;
  label: string;
  route: string;
  display_order: number;
  grid_span: string;
  has_content: boolean;
  content_type: 'hero' | 'image' | 'cards' | 'analytics' | 'ad' | 'reports' | 'templates' | 'links';
  description: string;
  edit_route?: string;
}

export const useBentoLayout = () => {
  return useQuery({
    queryKey: ["bento-layout"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bento_layout")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) {
        console.error("Error fetching bento layout:", error);
        throw error;
      }

      return data as BentoComponent[];
    },
  });
};

export const useUpdateBentoOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (components: BentoComponent[]) => {
      // Update each component's display_order
      const updates = components.map((component, index) =>
        supabase
          .from("bento_layout")
          .update({ display_order: index + 1 })
          .eq("component_id", component.component_id)
      );

      const results = await Promise.all(updates);
      
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        throw new Error("Failed to update some components");
      }

      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
      toast.success("Bento layout order saved successfully!");
    },
    onError: (error) => {
      console.error("Error updating bento layout:", error);
      toast.error("Failed to save bento layout order");
    },
  });
};
