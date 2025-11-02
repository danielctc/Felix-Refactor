import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { User } from "@supabase/supabase-js";
import ctcLogo from "@/assets/ctc-logo.png";

interface DashboardLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function DashboardLayout({ children, footer }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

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
    // Check authentication
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
        setUser(null);
      } else {
        setUser(session.user);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
        setUser(null);
      } else {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar isAdmin={isAdmin} />
        <div className="flex-1 flex flex-col bg-background">
          <header className="h-14 border-b bg-background flex items-center px-4 sticky top-0 z-10">
            <SidebarTrigger />
            <img src={ctcLogo} alt="Compare the Cloud" className="h-8 ml-4" />
            <div className="ml-auto flex items-center gap-4">
              <div className="text-sm text-muted-foreground">
                {user?.email}
              </div>
            </div>
          </header>
          <main className="flex-1 p-6">
            {children}
          </main>
          {footerContent && (
            <footer className="border-t border-border bg-muted/30 px-6 py-3 text-center">
              {footerContent}
            </footer>
          )}
        </div>
      </div>
    </SidebarProvider>
  );
}
