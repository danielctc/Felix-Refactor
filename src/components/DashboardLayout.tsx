import { createContext, useMemo } from "react";
import { Link } from "react-router-dom";
import { AppSidebar } from "@/components/AppSidebar";
import { BurgerMenu } from "@/components/BurgerMenu";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { DashboardAuthProvider, useDashboardAuth } from "@/features/dashboards/auth";
import { UserProfileButton } from "@/components/UserProfileButton";
import { cn } from "@/lib/utils";
import ctcLogo from "@/assets/ctc-logo.png";
import felixBackground from "@/assets/Felix_background_extract.png";
import type { Database } from "@/integrations/supabase/types";
import "@/styles/landing.css";
interface DashboardLayoutProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}
type AppRole = Database["public"]["Enums"]["app_role"];
interface DashboardAuthContextValue {
  user: any | null;
  session: any | null;
  roles: AppRole[];
  isAdmin: boolean;
  tenantIds: string[];
  loading: boolean;
}
export const DashboardAuthContext = createContext<DashboardAuthContextValue | null>(null);
function DashboardLayoutShell({
  children,
  footer,
  contentClassName,
}: DashboardLayoutProps) {
  const { isAdmin } = useDashboardAuth();
  
  const footerContent = useMemo(() => {
    if (footer === null) {
      return null;
    }
    if (footer) {
      return footer;
    }
    return <p className="text-xs font-medium tracking-wide text-muted-foreground">Guidance only - Mistakes can be made. Please always check results.</p>;
  }, [footer]);

  // Admin users get the sidebar, regular users get burger menu
  if (isAdmin) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <main 
          className="relative flex min-h-screen w-full flex-col bg-background"
          style={{
            backgroundImage: `url(${felixBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
          }}
        >
          <div className="absolute inset-0 bg-background/95 backdrop-blur-sm" />
          <div className="relative z-10 flex min-h-screen w-full flex-col">
          <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger className="h-8 w-8" />
            <Link to="/home" className="flex flex-1 items-center gap-3 hover:opacity-80 transition-opacity">
              <img src={ctcLogo} alt="CTC Logo" className="h-8 w-auto" />
            </Link>
            <UserProfileButton />
          </header>
          <div className={cn("flex-1 p-4 pt-6 md:p-8", contentClassName ?? "space-y-4")}>
            {children}
          </div>
          {footerContent && (
            <footer className="border-t bg-muted/40 px-4 py-3 text-center md:px-8">
              {footerContent}
            </footer>
          )}
          </div>
        </main>
      </SidebarProvider>
    );
  }

  // Regular users get burger menu
  return (
    <main 
      className="relative flex min-h-screen w-full flex-col bg-background"
      style={{
        backgroundImage: `url(${felixBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed'
      }}
    >
      <div className="absolute inset-0 bg-background/95 backdrop-blur-sm halftone-overlay" data-pdf-background="true" />
      <div className="relative z-10 flex min-h-screen w-full flex-col">
      <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <BurgerMenu />
        <Link to="/home" className="flex flex-1 items-center gap-3 hover:opacity-80 transition-opacity">
          <img src={ctcLogo} alt="CTC Logo" className="h-8 w-auto" />
        </Link>
        <UserProfileButton />
      </header>
      <div className={cn("flex-1 p-4 pt-6 md:p-8", contentClassName ?? "space-y-4")}>
        {children}
      </div>
      {footerContent && (
        <footer className="border-t bg-muted/40 px-4 py-3 text-center md:px-8">
          {footerContent}
        </footer>
      )}
      </div>
    </main>
  );
}
export function DashboardLayout({
  children,
  footer,
  contentClassName,
}: DashboardLayoutProps) {
  return (
    <DashboardAuthProvider>
      <DashboardLayoutShell footer={footer} contentClassName={contentClassName}>
        {children}
      </DashboardLayoutShell>
    </DashboardAuthProvider>
  );
}
export { useDashboardAuth } from "@/features/dashboards/auth";