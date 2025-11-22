import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function usePremiumStatus() {
  return useQuery({
    queryKey: ["premium-status"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { isPremium: false, expiresAt: null, userType: "end_user" };

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("is_premium, premium_expires_at, user_type")
        .eq("user_id", user.id)
        .maybeSingle();

      return {
        isPremium: profile?.is_premium ?? false,
        expiresAt: profile?.premium_expires_at,
        userType: profile?.user_type ?? "end_user",
      };
    },
  });
}
