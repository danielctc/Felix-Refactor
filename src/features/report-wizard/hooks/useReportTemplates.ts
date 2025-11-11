import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert } from "@/integrations/supabase/types";
import { toast } from "sonner";

export const useReportTemplates = (reportType?: string) => {
  return useQuery({
    queryKey: ["reportTemplates", reportType],
    queryFn: async () => {
      let query = supabase
        .from("report_templates")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (reportType) {
        query = query.eq("report_type", reportType);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

export const useSaveReportTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (template: TablesInsert<"report_templates">) => {
      const { data: userData } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("report_templates")
        .insert({
          ...template,
          created_by: userData.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reportTemplates"] });
      toast.success("Template saved successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to save template: ${error.message}`);
    },
  });
};

export const useUpdateReportTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<TablesInsert<"report_templates">>;
    }) => {
      const { data, error } = await supabase
        .from("report_templates")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reportTemplates"] });
      toast.success("Template updated successfully");
    },
  });
};

export const useDeleteReportTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templateId: string) => {
      const { error } = await supabase
        .from("report_templates")
        .delete()
        .eq("id", templateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reportTemplates"] });
      toast.success("Template deleted successfully");
    },
  });
};

export const useBulkDeleteTemplates = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templateIds: string[]) => {
      const { error } = await supabase
        .from("report_templates")
        .delete()
        .in("id", templateIds);

      if (error) throw error;
    },
    onSuccess: (_, templateIds) => {
      queryClient.invalidateQueries({ queryKey: ["reportTemplates"] });
      toast.success(`${templateIds.length} template(s) deleted`);
    },
  });
};
