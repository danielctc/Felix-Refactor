import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function GlobalFontProvider({ children }: { children: React.ReactNode }) {
  const { data: typography } = useQuery({
    queryKey: ['design-system-typography'],
    queryFn: async () => {
      const { data } = await supabase
        .from('design_system')
        .select('tokens')
        .eq('name', 'global-typography')
        .maybeSingle();
      return data?.tokens as { fontSans?: string; fontHeading?: string; fontMono?: string } | null;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  useEffect(() => {
    if (typography) {
      if (typography.fontSans) {
        document.documentElement.style.setProperty(
          '--font-sans',
          `'${typography.fontSans}', sans-serif`
        );
      }
      if (typography.fontHeading) {
        document.documentElement.style.setProperty(
          '--font-heading',
          `'${typography.fontHeading}', sans-serif`
        );
      }
      if (typography.fontMono) {
        document.documentElement.style.setProperty(
          '--font-mono',
          `'${typography.fontMono}', monospace`
        );
      }
    }
  }, [typography]);

  return <>{children}</>;
}
