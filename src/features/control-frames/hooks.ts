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
      // Table doesn't exist yet - return empty array
      return [] as ControlFrameTemplate[];
    },
  });
}
