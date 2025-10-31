import { useEffect, useState } from "react";
import {
  Home,
  FileText,
  Users,
  Settings,
  LogOut,
  ShieldCheck,
  Palette,
  PenSquare,
  FileCode2,
  Megaphone,
  BarChart3,
  Building2,
  Wand2,
} from "lucide-react";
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
  { title: "Home", url: "/home", icon: Home },
  { title: "Build report", url: "/reports/build", icon: Wand2 },
  { title: "Reports", url: "/reports", icon: FileText },
  { title: "Partners", url: "/partners", icon: Users },
];

const adminItems = [
  { title: "User approvals", url: "/admin/users", icon: ShieldCheck },
  { title: "Design system", url: "/admin/design-system", icon: Palette },
  { title: "Prompts", url: "/admin/prompts", icon: FileCode2 },
  { title: "Report designer", url: "/admin/designer", icon: PenSquare },
  { title: "Advertisements", url: "/admin/advertisements", icon: Megaphone },
  { title: "Partners", url: "/admin/partners", icon: Building2 },
  { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
];

// Temporary override to keep admin pages visible while they are being built.
const FORCE_ADMIN_VISIBILITY = true;

interface AppSidebarProps {
  isAdmin?: boolean;
}

export function AppSidebar({ isAdmin: initialIsAdmin = false }: AppSidebarProps) {
  const navigate = useNavigate();
  const [hasAdminAccess, setHasAdminAccess] = useState(
    initialIsAdmin || FORCE_ADMIN_VISIBILITY
  );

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
        if (!cancelled)
          setHasAdminAccess(FORCE_ADMIN_VISIBILITY || initialIsAdmin);
        return;
      }

      const { data, error } = await supabase.rpc("has_role", {
        _role: "admin",
        _user_id: session.user.id,
      });

      if (!cancelled) {
        setHasAdminAccess(FORCE_ADMIN_VISIBILITY || (!error && Boolean(data)));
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
  }, [initialIsAdmin]);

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
