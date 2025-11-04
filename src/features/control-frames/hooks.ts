import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export interface ControlFrameTemplate {
  id: string;
  name: string;
  description: string | null;
  template: Record<string, unknown> | null;
  is_active: boolean;
  is_default: boolean | null;
  display_order: number | null;
}

export function useControlFrames() {
  return useQuery({
    queryKey: ["control-frames"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("control_frames")
        .select("id, name, description, template, is_active, is_default, display_order")
        .eq("is_active", true)
        .order("display_order", { ascending: true })
        .order("name", { ascending: true });

      if (error) throw error;
      return (data ?? []) as ControlFrameTemplate[];
    },
  });
}
