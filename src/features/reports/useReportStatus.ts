import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export type ReportStatus = 'draft' | 'published' | 'archived';

export function useReportStatus(reportId: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: report, isLoading } = useQuery({
    queryKey: ['report-status', reportId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('report')
        .select('id, slug, title, status, created_at, updated_at')
        .eq('id', reportId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!reportId,
  });

  const updateStatus = useMutation({
    mutationFn: async ({ status, title }: { status: ReportStatus; title?: string }) => {
      const updateData: any = { status, updated_at: new Date().toISOString() };
      if (title) updateData.title = title;

      const { error } = await supabase
        .from('report')
        .update(updateData)
        .eq('id', reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['report-status', reportId] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast({
        title: "Report updated",
        description: "Report status has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update report status",
        variant: "destructive",
      });
    },
  });

  return {
    report,
    isLoading,
    updateStatus: updateStatus.mutate,
    isUpdating: updateStatus.isPending,
  };
}
