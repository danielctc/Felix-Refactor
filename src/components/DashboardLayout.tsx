import { useMemo } from "react";

import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardAuthProvider, useDashboardAuth } from "@/features/dashboards/auth";
import ctcLogo from "@/assets/ctc-logo.png";

interface DashboardLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
}

function DashboardLayoutShell({ children, footer }: DashboardLayoutProps) {
  const { user, isAdmin } = useDashboardAuth();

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

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <AppSidebar isAdmin={isAdmin} />
        <div className="flex flex-1 flex-col bg-background">
          <header className="sticky top-0 z-10 flex h-14 items-center border-b bg-background px-4">
            <SidebarTrigger />
            <img src={ctcLogo} alt="Compare the Cloud" className="ml-4 h-8" />
            <div className="ml-auto flex items-center gap-4">
              <div className="text-sm text-muted-foreground">{user?.email}</div>
            </div>
          </header>
          <main className="flex-1 p-6">{children}</main>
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

export function DashboardLayout({ children, footer }: DashboardLayoutProps) {
  return (
    <DashboardAuthProvider>
      <DashboardLayoutShell footer={footer}>{children}</DashboardLayoutShell>
    </DashboardAuthProvider>
  );
}

export { useDashboardAuth } from "@/features/dashboards/auth";
