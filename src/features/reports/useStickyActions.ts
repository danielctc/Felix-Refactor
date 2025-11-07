import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { toast } from "@/hooks/use-toast";
import type { ReportRow } from "./hooks";

export const useStickyActions = () => {
  const queryClient = useQueryClient();

  const toggleSticky = useMutation({
    mutationFn: async ({ reportId, isSticky, stickyOrder }: { 
      reportId: string; 
      isSticky: boolean;
      stickyOrder: number | null;
    }) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");

      const { error } = await supabase
        .from("report")
        .update({ 
          is_sticky: isSticky,
          sticky_order: stickyOrder,
        })
        .eq("id", reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast({
        title: "Success",
        description: "Report sticky status updated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStickyOrder = useMutation({
    mutationFn: async ({ reportId, order }: { reportId: string; order: number }) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");

      const { error } = await supabase
        .from("report")
        .update({ sticky_order: order })
        .eq("id", reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      toast({
        title: "Success",
        description: "Sticky order updated",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    toggleSticky,
    updateStickyOrder,
    isUpdating: toggleSticky.isPending || updateStickyOrder.isPending,
  };
};
