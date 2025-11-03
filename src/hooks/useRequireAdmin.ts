import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { useDashboardAuth } from "@/components/DashboardLayout";

interface UseRequireAdminOptions {
  redirectTo?: string | null;
}

export function useRequireAdmin(options: UseRequireAdminOptions = {}) {
  const { redirectTo = "/home" } = options;
  const navigate = useNavigate();
  const { isAdmin, loading } = useDashboardAuth();

  useEffect(() => {
    if (!loading && !isAdmin && redirectTo) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAdmin, loading, navigate, redirectTo]);

  return { isAdmin, loading };
}
