import { useEffect, useState } from "react";
import {
  Home,
  LayoutDashboard,
  Search,
  FileText,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Bell,
  Activity,
} from "lucide-react";
import { Home, FileText, Users, Settings, LogOut, ShieldCheck, PenSquare } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const mainItems = [
  { title: "Overview", url: "/", icon: Home },
  { title: "Dashboards", url: "/dashboards", icon: LayoutDashboard },
  { title: "Searches", url: "/searches", icon: Search },
  { title: "Reports", url: "/reports", icon: FileText },
  { title: "Partners", url: "/partners", icon: Users },
];

const adminItems = [
  { title: "Overview", url: "/admin/overview", icon: LayoutDashboard },
  { title: "Prompts", url: "/admin/prompts", icon: FileText },
  { title: "Partner weighting", url: "/admin/partner-weighting", icon: SlidersHorizontal },
  { title: "Email & alerts", url: "/admin/email-alerts", icon: Bell },
  { title: "System", url: "/admin/system", icon: Activity },
  { title: "Settings", url: "/admin/settings", icon: Settings },
  { title: "User approvals", url: "/admin/users", icon: ShieldCheck },
  { title: "Report designer", url: "/admin/designer", icon: PenSquare },
];

interface AppSidebarProps {
  isAdmin?: boolean;
}

export function AppSidebar({ isAdmin: initialIsAdmin = false }: AppSidebarProps) {
  const navigate = useNavigate();
  const [hasAdminAccess, setHasAdminAccess] = useState(initialIsAdmin);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Error signing out");
    } else {
      toast.success("Signed out successfully");
      navigate("/auth");
    }
  };

  const getNavCls = ({ isActive }: { isActive: boolean }) =>
    isActive ? "bg-accent text-accent-foreground" : "hover:bg-accent/50";

  useEffect(() => {
    let cancelled = false;

    const resolveRole = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        if (!cancelled) setHasAdminAccess(false);
        return;
      }

      const { data, error } = await supabase.rpc("has_role", {
        _role: "admin",
        _user_id: session.user.id,
      });

      if (!cancelled) {
        setHasAdminAccess(!error && Boolean(data));
      }
    };

    resolveRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      resolveRole();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} end className={getNavCls}>
                      <item.icon />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {hasAdminAccess && (
          <SidebarGroup>
            <SidebarGroupLabel>Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink to={item.url} className={getNavCls}>
                        <item.icon />
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <NavLink to="/settings" className={getNavCls}>
                <Settings />
                <span>Settings</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <button onClick={handleSignOut} className="w-full">
                <LogOut />
                <span>Sign Out</span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
