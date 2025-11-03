import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { extractTenantIds } from "@/features/reports/tenant-utils";
import ctcLogo from "@/assets/ctc-logo.png";

type AppRole = Database["public"]["Enums"]["app_role"];

interface DashboardAuthContextValue {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  isAdmin: boolean;
  tenantIds: string[];
  loading: boolean;
}

const DashboardAuthContext = createContext<DashboardAuthContextValue | null>(null);

async function fetchUserRoles(userId: string): Promise<AppRole[]> {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (error) {
    console.error("Failed to load user roles", error);
    return [];
  }

  const roles = (data ?? []).map((row) => row.role as AppRole);
  return Array.from(new Set(roles));
}

interface DashboardAuthProviderProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function DashboardAuthProvider({ children, fallback }: DashboardAuthProviderProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const handleSessionChange = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    setUser(nextSession?.user ?? null);

    if (!nextSession?.user) {
      setRoles([]);
      return;
    }

    const nextRoles = await fetchUserRoles(nextSession.user.id);
    setRoles(nextRoles);
  }, []);

  useEffect(() => {
    let isActive = true;

    const resolveSession = async () => {
      setLoading(true);

      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();

      if (!isActive) return;

      if (!currentSession) {
        await handleSessionChange(null);
        setLoading(false);
        navigate("/auth");
        return;
      }

      await handleSessionChange(currentSession);
      setLoading(false);
    };

    void resolveSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!isActive) return;

      if (!nextSession) {
        await handleSessionChange(null);
        navigate("/auth");
        return;
      }

      await handleSessionChange(nextSession);
    });

    return () => {
      isActive = false;
      subscription.unsubscribe();
    };
  }, [handleSessionChange, navigate]);

  const tenantIds = useMemo(() => extractTenantIds(session), [session]);
  const isAdmin = useMemo(() => roles.includes("admin" as AppRole), [roles]);

  const contextValue = useMemo<DashboardAuthContextValue>(
    () => ({
      user,
      session,
      roles,
      isAdmin,
      tenantIds,
      loading,
    }),
    [user, session, roles, isAdmin, tenantIds, loading],
  );

  const loadingFallback = fallback ?? (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-6">
        <img src={ctcLogo} alt="Compare the Cloud" className="h-16 w-auto animate-pulse" />
        <div className="h-1 w-48 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-full origin-left animate-pulse bg-primary" />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return <>{loadingFallback}</>;
  }

  return (
    <DashboardAuthContext.Provider value={contextValue}>{children}</DashboardAuthContext.Provider>
  );
}

export function useDashboardAuth() {
  const context = useContext(DashboardAuthContext);

  if (!context) {
    throw new Error("useDashboardAuth must be used within DashboardAuthProvider");
  }

  return context;
}
