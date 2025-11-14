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
import { retryWithBackoff, requestCache } from "@/lib/retry-helper";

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
  
  // Use request cache to prevent duplicate simultaneous requests
  return requestCache.get<AppRole[]>(`user-roles-${userId}`, async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      console.error("[Auth] Supabase client not available");
      return [];
    }
    
    try {
      // Wrap the query in retry logic
      const result = await retryWithBackoff(
        async () => {
          const { data, error } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", userId);

          if (error) {
            throw error;
          }

          return data;
        },
        {
          maxRetries: 3,
          initialDelayMs: 100,
          maxDelayMs: 1600,
          timeoutMs: 10000,
        }
      );

      const roles = (result ?? []).map((row) => row.role as AppRole);
      console.log("[Auth] Roles fetched successfully:", roles);
      return Array.from(new Set(roles));
    } catch (error) {
      console.error("[Auth] Failed to load user roles after retries:", error);
      return [];
    }
  });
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
    let isRefreshing = false;
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null;

    const resolveSession = async () => {
      console.log("[Auth] Starting session resolution...");
      setLoading(true);
      
      // Safety timeout - ensure loading never stays true for more than 3 seconds
      loadingTimeout = setTimeout(() => {
        console.log("[Auth] Loading timeout reached, clearing loading state");
        setLoading(false);
      }, 3000);

      const supabase = getSupabaseClient();
      if (!supabase) {
        console.error("[Auth] Supabase client not available");
        if (loadingTimeout) clearTimeout(loadingTimeout);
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
          console.log("[Auth] No session found");
          
          // Try to recover session one more time before redirecting
          console.log("[Auth] Attempting session recovery...");
          const { data: { session: recoveredSession } } = await supabase.auth.getSession();
          
          if (recoveredSession) {
            console.log("[Auth] Session recovered successfully");
            if (loadingTimeout) clearTimeout(loadingTimeout);
            // Don't await - let role fetching happen in background
            handleSessionChange(recoveredSession).catch(err => {
              console.error("[Auth] Error in handleSessionChange:", err);
            });
            setLoading(false);
            return;
          }
          
          console.log("[Auth] Session recovery failed, will redirect to /auth");
          if (loadingTimeout) clearTimeout(loadingTimeout);
          await handleSessionChange(null);
          setLoading(false);
          
          // Only redirect if not already on auth page - increased timeout to allow token refresh
          const currentPath = location.pathname;
          if (currentPath !== "/auth" && currentPath !== "/pending-approval" && currentPath !== "/") {
            // Increased timeout to 500ms to allow for token refresh
            redirectTimeout = setTimeout(() => {
              if (!isRefreshing) {
                console.log("[Auth] Redirecting to /auth after timeout");
                navigate("/auth");
              }
            }, 500);
          }
          return;
        }

        // Check user approval status
        const { data: profile, error: profileError } = await supabase
          .from("user_profiles")
          .select("status")
          .eq("user_id", currentSession.user.id)
          .single();

        // Handle missing profile - user might not have completed registration
        if (profileError || !profile) {
          console.log("[Auth] No user profile found, user may need to complete registration");
          if (loadingTimeout) clearTimeout(loadingTimeout);
          // Don't await - let role fetching happen in background
          handleSessionChange(currentSession).catch(err => {
            console.error("[Auth] Error in handleSessionChange:", err);
          });
          setLoading(false);
          return;
        }

        if (profile?.status === "pending") {
          console.log("[Auth] User pending approval, redirecting");
          if (loadingTimeout) clearTimeout(loadingTimeout);
          // Don't await - let role fetching happen in background
          handleSessionChange(currentSession).catch(err => {
            console.error("[Auth] Error in handleSessionChange:", err);
          });
          setLoading(false);
          
          // Only redirect if not already on pending page
          if (location.pathname !== "/pending-approval") {
            redirectTimeout = setTimeout(() => {
              navigate("/pending-approval");
            }, 500);
          }
          return;
        }

        if (profile?.status === "disabled") {
          console.log("[Auth] User account disabled");
          if (loadingTimeout) clearTimeout(loadingTimeout);
          await supabase.auth.signOut();
          setLoading(false);
          
          if (location.pathname !== "/auth") {
            redirectTimeout = setTimeout(() => {
              navigate("/auth");
            }, 500);
          }
          return;
        }

        console.log("[Auth] Fetching user roles...");
        if (loadingTimeout) clearTimeout(loadingTimeout);
        // Don't await - let role fetching happen in background to avoid blocking UI
        handleSessionChange(currentSession).catch(err => {
          console.error("[Auth] Error in handleSessionChange:", err);
        });
        console.log("[Auth] Auth complete, loading = false");
        setLoading(false);
      } catch (error) {
        console.error("[Auth] Error during session resolution:", error);
        if (loadingTimeout) clearTimeout(loadingTimeout);
        setLoading(false);
        
        // Don't redirect immediately on error - give time for recovery
        if (location.pathname !== "/auth") {
          redirectTimeout = setTimeout(() => {
            console.log("[Auth] Redirecting to /auth after error");
            navigate("/auth");
          }, 500);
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
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!isActive) return;

      console.log("[Auth] Auth state changed:", event, nextSession ? "has session" : "no session");

      // Don't redirect during token refresh events
      if (event === "TOKEN_REFRESHED") {
        console.log("[Auth] Token refreshed successfully");
        if (loadingTimeout) clearTimeout(loadingTimeout);
        isRefreshing = true;
        if (nextSession) {
          // Don't await - let role fetching happen in background
          handleSessionChange(nextSession).catch(err => {
            console.error("[Auth] Error in handleSessionChange:", err);
          });
        }
        setLoading(false); // Ensure loading screen clears
        // Clear the refresh flag after a short delay
        setTimeout(() => {
          isRefreshing = false;
        }, 1000);
        return;
      }

      // Handle SIGNED_OUT event
      if (event === "SIGNED_OUT") {
        console.log("[Auth] User signed out");
        if (loadingTimeout) clearTimeout(loadingTimeout);
        await handleSessionChange(null);
        setLoading(false); // Ensure loading screen clears
        const currentPath = location.pathname;
        if (currentPath !== "/auth" && currentPath !== "/") {
          redirectTimeout = setTimeout(() => {
            navigate("/auth");
          }, 500);
        }
        return;
      }

      // Handle session changes
      if (!nextSession) {
        console.log("[Auth] Session lost, preparing to redirect");
        if (loadingTimeout) clearTimeout(loadingTimeout);
        await handleSessionChange(null);
        setLoading(false); // Ensure loading screen clears
        
        const currentPath = location.pathname;
        if (currentPath !== "/auth" && currentPath !== "/") {
          redirectTimeout = setTimeout(() => {
            if (!isRefreshing) {
              console.log("[Auth] Redirecting to /auth");
              navigate("/auth");
            }
          }, 500);
        }
        return;
      }

      // Handle SIGNED_IN and other events with a session
      if (loadingTimeout) clearTimeout(loadingTimeout);
      // Don't await - let role fetching happen in background to avoid blocking UI
      handleSessionChange(nextSession).catch(err => {
        console.error("[Auth] Error in handleSessionChange:", err);
      });
      setLoading(false); // Ensure loading screen clears immediately
    });

    return () => {
      isActive = false;
      if (redirectTimeout) clearTimeout(redirectTimeout);
      if (loadingTimeout) clearTimeout(loadingTimeout);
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
