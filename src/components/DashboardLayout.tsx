import { useMemo } from "react";

import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardAuthProvider, useDashboardAuth } from "@/features/dashboards/auth";
import ctcLogo from "@/assets/ctc-logo.png";
import type { Database } from "@/integrations/supabase/types";
import { extractTenantIds } from "@/features/reports/tenant-utils";
import { Loader2 } from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

type AppRole = Database["public"]["Enums"]["app_role"];

interface DashboardAuthContextValue {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  isAdmin: boolean;
  tenantIds: string[];
  loading: boolean;
}

export const DashboardAuthContext = createContext<DashboardAuthContextValue | null>(null);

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

export function useDashboardAuth() {
  const context = useContext(DashboardAuthContext);

  if (!context) {
    throw new Error("useDashboardAuth must be used within DashboardLayout");
  }

  return context;
}

export function DashboardLayout({ children, footer }: DashboardLayoutProps) {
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

  const footerContent = useMemo(() => {
    if (footer === null) {
      return null;
    }

    if (footer) {
      return footer;
    }

    return (
      <p className="text-xs font-medium tracking-wide text-muted-foreground">
        Guidance only — not a contract.
      </p>
    );
  }, [footer]);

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span className="text-sm font-medium tracking-wide">Loading workspace…</span>
        </div>
      </div>
    </SidebarProvider>
  );
}

export function DashboardLayout({ children, footer }: DashboardLayoutProps) {
  return (
    <DashboardAuthProvider>
      <DashboardLayoutShell footer={footer}>{children}</DashboardLayoutShell>
    </DashboardAuthProvider>
  );
}

export { useDashboardAuth } from "@/features/dashboards/auth";
