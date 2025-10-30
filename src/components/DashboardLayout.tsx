import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { User } from "@supabase/supabase-js";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const loadUserContext = useCallback(async (authUser: User) => {
    setProfileLoading(true);

    const [{ data: profileData, error: profileError }, { data: rolesData, error: rolesError }] = await Promise.all([
      supabase
        .from("profiles")
        .select<Tables<"profiles">>("*")
        .eq("id", authUser.id)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", authUser.id),
    ]);

    if (profileError) {
      console.error("Failed to load profile", profileError);
    }

    if (rolesError) {
      console.error("Failed to load roles", rolesError);
    }

    setProfile(profileData ?? null);
    setIsAdmin((rolesData ?? []).some((role) => role.role === "admin"));
    setProfileLoading(false);
  }, []);

  useEffect(() => {
    // Check authentication
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        setProfileLoading(false);
      } else {
        setUser(session.user);
        loadUserContext(session.user);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        setProfileLoading(false);
      } else {
        setUser(session.user);
        loadUserContext(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, loadUserContext]);

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  }, [navigate]);

  if (loading || profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!profile || profile.status !== "active") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md space-y-4 text-center">
          <h1 className="text-3xl font-bold">Awaiting approval</h1>
          <p className="text-muted-foreground">
            {profile?.status === "disabled"
              ? "Your account has been disabled. Please contact an administrator if you believe this is an error."
              : "Thanks for signing up! Your account is awaiting approval. We'll send you an email as soon as you're approved."}
          </p>
          <Button onClick={handleSignOut} className="w-full sm:w-auto">
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar isAdmin={isAdmin} />
        <div className="flex-1 flex flex-col">
          <header className="h-14 border-b bg-background flex items-center px-4 sticky top-0 z-10">
            <SidebarTrigger />
            <div className="ml-auto flex items-center gap-4">
              <div className="text-sm text-muted-foreground">
                {user?.email}
              </div>
            </div>
          </header>
          <main className="flex-1 p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
