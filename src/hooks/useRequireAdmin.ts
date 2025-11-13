import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface UseRequireAdminOptions {
  redirectTo?: string | null;
  requireSuperadmin?: boolean;
}

export function useRequireAdmin(options: UseRequireAdminOptions = {}) {
  const { redirectTo = "/home", requireSuperadmin = false } = options;
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAdminStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        // Check if user has admin or superadmin role
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .in("role", ["admin", "superadmin"]);

        const hasSuperadmin = roles?.some(r => r.role === "superadmin");
        const hasAdmin = roles?.some(r => r.role === "admin" || r.role === "superadmin");
        
        setIsSuperadmin(!!hasSuperadmin);
        setIsAdmin(!!hasAdmin);
        setLoading(false);
      } catch (error) {
        console.error("Error checking admin status:", error);
        setIsAdmin(false);
        setLoading(false);
      }
    };

    checkAdminStatus();
  }, []);

  useEffect(() => {
    if (!loading && redirectTo) {
      if (requireSuperadmin && !isSuperadmin) {
        navigate(redirectTo, { replace: true });
      } else if (!requireSuperadmin && !isAdmin) {
        navigate(redirectTo, { replace: true });
      }
    }
  }, [isAdmin, isSuperadmin, loading, navigate, redirectTo, requireSuperadmin]);

  return { isAdmin, isSuperadmin, loading };
}
