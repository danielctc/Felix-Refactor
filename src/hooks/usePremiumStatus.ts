import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function usePremiumStatus() {
  return useQuery({
    queryKey: ["premium-status"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return { isPremium: false, expiresAt: null, userType: "end_user" };

      // Check if user has admin or superadmin role
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .in("role", ["admin", "superadmin"]);

      const isAdmin = roles && roles.length > 0;

      const { data: profile } = await supabase
        .from("user_profiles")
        .select("is_premium, premium_expires_at, user_type")
        .eq("user_id", user.id)
        .maybeSingle();

      // Admins and superadmins automatically get premium
      const isPremium = isAdmin || (profile?.is_premium ?? false);

      return {
        isPremium,
        expiresAt: profile?.premium_expires_at,
        userType: profile?.user_type ?? "end_user",
      };
    },
  });
}
