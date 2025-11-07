import { useQuery } from "@tanstack/react-query";

import { getSupabaseClient } from "@/lib/supabase-safe";

export interface ControlFrameTemplate {
  id: string;
  name: string;
  description: string | null;
  content: string;
  version: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export function useControlFrames() {
  return useQuery({
    queryKey: ["control-frames"],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return [] as ControlFrameTemplate[];
      }

      const { data, error } = await supabase
        .from("control_frame_templates")
        .select("id, name, description, content, version, is_active, created_at, updated_at")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (error) throw error;
      return (data ?? []) as ControlFrameTemplate[];
    },
  });
}
