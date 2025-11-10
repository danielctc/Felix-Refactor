import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ChartConfig {
  colors: string[];
  useGradients: boolean;
  gradients: Array<{
    id: string;
    type: 'linear' | 'radial';
    colors: string[];
    angle?: number;
  }>;
}

export interface ReportType {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  chart_config?: ChartConfig;
}

export function useReportTypes() {
  return useQuery({
    queryKey: ["report-types"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_types")
        .select("*")
        .eq("is_active", true)
        .order("name");

      if (error) throw error;
      return data as unknown as ReportType[];
    },
  });
}

export function useAllReportTypes() {
  return useQuery({
    queryKey: ["report-types", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_types")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as unknown as ReportType[];
    },
  });
}

export function useCreateReportType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reportType: { name: string; description?: string }) => {
      const { data, error } = await supabase
        .from("report_types")
        .insert([reportType])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-types"] });
    },
  });
}

export function useUpdateReportType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<ReportType> & { id: string }) => {
      const { data, error } = await supabase
        .from("report_types")
        .update(updates as any)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-types"] });
    },
  });
}

export function useDeleteReportType() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("report_types")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-types"] });
    },
  });
}

export function useUpdateReportTypeChartConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, chartConfig }: { id: string; chartConfig: ChartConfig }) => {
      const { data, error } = await supabase
        .from("report_types")
        .update({ chart_config: chartConfig as any })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-types"] });
    },
  });
}

export function useReportTypeChartConfig(reportTypeId: string | null) {
  return useQuery({
    queryKey: ["report-type-chart-config", reportTypeId],
    queryFn: async () => {
      if (!reportTypeId) return null;
      
      const { data, error } = await supabase
        .from("report_types")
        .select("chart_config")
        .eq("id", reportTypeId)
        .single();

      if (error) throw error;
      return data.chart_config as unknown as ChartConfig | null;
    },
    enabled: !!reportTypeId,
  });
}

// Report Type Assets hooks
export interface ReportTypeAsset {
  id: string;
  report_type: string;
  image_url: string | null;
  thumbnail_url: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export function useReportTypeAssets() {
  return useQuery({
    queryKey: ["report-type-assets"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_type_assets")
        .select("*")
        .order("report_type");

      if (error) throw error;
      return data as ReportTypeAsset[];
    },
  });
}

export function useReportTypeAsset(reportType: string) {
  return useQuery({
    queryKey: ["report-type-asset", reportType],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_type_assets")
        .select("*")
        .eq("report_type", reportType)
        .maybeSingle();

      if (error) throw error;
      return data as ReportTypeAsset | null;
    },
    enabled: !!reportType,
  });
}

export function useGenerateReportTypeImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reportType: string) => {
      const { data, error } = await supabase.functions.invoke("generate-report-type-images", {
        body: { reportType },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (_data, reportType) => {
      queryClient.invalidateQueries({ queryKey: ["report-type-assets"] });
      queryClient.invalidateQueries({ queryKey: ["report-type-asset", reportType] });
    },
  });
}

