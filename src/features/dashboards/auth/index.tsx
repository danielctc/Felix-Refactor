import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import type { Session, User } from "@supabase/supabase-js";

import { getSupabaseClient } from "@/lib/supabase-safe";
import type { Database } from "@/integrations/supabase/types";
import { extractTenantIds } from "@/features/reports/tenant-utils";
import { MatrixRain } from "@/components/MatrixRain";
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
  console.log("[Auth] Fetching roles for user:", userId);
  
  const supabase = getSupabaseClient();
  if (!supabase) {
    console.error("[Auth] Supabase client not available");
    return [];
  }
  
  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    if (error) {
      console.error("[Auth] Failed to load user roles:", error);
      return [];
    }

    const roles = (data ?? []).map((row) => row.role as AppRole);
    console.log("[Auth] Roles fetched successfully:", roles);
    return Array.from(new Set(roles));
  } catch (error) {
    console.error("[Auth] Exception fetching roles:", error);
    return [];
  }
}

interface DashboardAuthProviderProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function DashboardAuthProvider({ children, fallback }: DashboardAuthProviderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loading, setLoading] = useState(true);

  const handleSessionChange = useCallback(async (nextSession: Session | null) => {
    console.log("[Auth] handleSessionChange called, session:", nextSession ? "exists" : "null");
    setSession(nextSession);
    setUser(nextSession?.user ?? null);

    if (!nextSession?.user) {
      console.log("[Auth] No user in session, clearing roles");
      setRoles([]);
      return;
    }

    console.log("[Auth] About to fetch roles for user:", nextSession.user.id);
    const nextRoles = await fetchUserRoles(nextSession.user.id);
    console.log("[Auth] Setting roles:", nextRoles);
    setRoles(nextRoles);
    console.log("[Auth] handleSessionChange complete");
  }, []);

  useEffect(() => {
    let isActive = true;
    let redirectTimeout: ReturnType<typeof setTimeout> | null = null;

    const resolveSession = async () => {
      console.log("[Auth] Starting session resolution...");
      setLoading(true);

      const supabase = getSupabaseClient();
      if (!supabase) {
        console.error("[Auth] Supabase client not available");
        setLoading(false);
        return;
      }

      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        
        console.log("[Auth] Session fetched:", currentSession ? "exists" : "null");

        if (!isActive) {
          console.log("[Auth] Component unmounted, aborting");
          return;
        }

        if (!currentSession) {
          console.log("[Auth] No session, redirecting to /auth");
          await handleSessionChange(null);
          setLoading(false);
          
          // Only redirect if not already on auth page
          const currentPath = location.pathname;
          if (currentPath !== "/auth" && currentPath !== "/pending-approval" && currentPath !== "/") {
            // Debounce redirect to prevent loops
            redirectTimeout = setTimeout(() => {
              navigate("/auth");
            }, 100);
          }
          return;
        }

        // Check user approval status
        const { data: profile } = await supabase
          .from("user_profiles")
          .select("status")
          .eq("user_id", currentSession.user.id)
          .single();

        if (profile?.status === "pending") {
          console.log("[Auth] User pending approval, redirecting");
          await handleSessionChange(currentSession);
          setLoading(false);
          
          // Only redirect if not already on pending page
          if (location.pathname !== "/pending-approval") {
            redirectTimeout = setTimeout(() => {
              navigate("/pending-approval");
            }, 100);
          }
          return;
        }

        if (profile?.status === "disabled") {
          console.log("[Auth] User account disabled");
          await supabase.auth.signOut();
          setLoading(false);
          
          if (location.pathname !== "/auth") {
            redirectTimeout = setTimeout(() => {
              navigate("/auth");
            }, 100);
          }
          return;
        }

        console.log("[Auth] Fetching user roles...");
        await handleSessionChange(currentSession);
        console.log("[Auth] Auth complete, loading = false");
        setLoading(false);
      } catch (error) {
        console.error("[Auth] Error during session resolution:", error);
        setLoading(false);
        
        if (location.pathname !== "/auth") {
          redirectTimeout = setTimeout(() => {
            navigate("/auth");
          }, 100);
        }
      }
    };

    void resolveSession();

    const supabase = getSupabaseClient();
    if (!supabase) {
      console.error("[Auth] Supabase client not available for auth state listener");
      return () => {
        isActive = false;
        if (redirectTimeout) clearTimeout(redirectTimeout);
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!isActive) return;

      if (!nextSession) {
        await handleSessionChange(null);
        
        const currentPath = location.pathname;
        if (currentPath !== "/auth" && currentPath !== "/") {
          redirectTimeout = setTimeout(() => {
            navigate("/auth");
          }, 100);
        }
        return;
      }

      await handleSessionChange(nextSession);
    });

    return () => {
      isActive = false;
      if (redirectTimeout) clearTimeout(redirectTimeout);
      subscription.unsubscribe();
    };
  }, [handleSessionChange, navigate, location.pathname]);

  const tenantIds = useMemo(() => extractTenantIds(session), [session]);
  const isAdmin = useMemo(() => 
    roles.includes("admin" as AppRole) || roles.includes("superadmin" as AppRole), 
    [roles]
  );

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
    <div className="relative flex min-h-screen items-center justify-center bg-black overflow-hidden">
      <MatrixRain />
      <div className="relative z-10 flex flex-col items-center gap-6 px-4">
        <div className="rounded-2xl bg-black/50 backdrop-blur-sm border border-primary/20 p-8 shadow-2xl shadow-primary/20">
          <img src={ctcLogo} alt="Compare the Cloud" className="h-16 w-auto animate-pulse" />
        </div>
        <div className="flex flex-col items-center gap-3">
          <div className="h-1 w-48 overflow-hidden rounded-full bg-white/20">
            <div className="h-full w-full origin-left animate-pulse bg-white" />
          </div>
          <p className="text-sm text-white font-mono">Loading your workspace...</p>
          <button
            onClick={() => {
              // @ts-ignore - DOM types
              window.location.href = '/auth';
            }}
            className="mt-4 text-xs text-white/70 underline hover:text-white transition-colors font-mono"
          >
            Taking too long? Click here to restart
          </button>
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
