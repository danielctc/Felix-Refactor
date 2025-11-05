import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

type ReportCost = Tables<"report_costs">;

export function useReportCosts() {
  return useQuery({
    queryKey: ["report-costs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_costs")
        .select("*")
        .order("report_type")
        .order("detail_level");
      
      if (error) throw error;
      return data as ReportCost[];
    },
  });
}

export function useUpdateReportCost() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & TablesUpdate<"report_costs">) => {
      const { data, error } = await supabase
        .from("report_costs")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-costs"] });
      toast({ title: "Report cost updated successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to update report cost", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });
}

export function useBulkUpdateReportCosts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (updates: Array<{ id: string } & TablesUpdate<"report_costs">>) => {
      const promises = updates.map(({ id, ...update }) =>
        supabase
          .from("report_costs")
          .update(update)
          .eq("id", id)
          .select()
          .single()
      );
      
      const results = await Promise.all(promises);
      const errors = results.filter(r => r.error);
      
      if (errors.length > 0) {
        throw new Error(`Failed to update ${errors.length} cost(s)`);
      }
      
      return results.map(r => r.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-costs"] });
      toast({ title: "All report costs updated successfully" });
    },
    onError: (error) => {
      toast({ 
        title: "Failed to update report costs", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });
}
