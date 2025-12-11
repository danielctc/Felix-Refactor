import { type ComponentType } from "react";
import {
  FileText,
  Settings,
  LogOut,
  ShieldCheck,
  Palette,
  Cpu,
  FileCode2,
  Megaphone,
  BarChart3,
  Building2,
  Sparkles,
  MessageSquareText,
  Frame,
  Link as LinkIcon,
  DollarSign,
  PieChart,
  Wrench,
  FlaskConical,
  Database,
  LayoutGrid,
  Star,
  Layout,
  Wand2,
  Package,
  Store,
  AlertTriangle,
  ArrowLeftRight,
  TestTube,
  Mail,
  BookOpen,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { toast } from "sonner";
import { useDashboardAuth } from "./DashboardLayout";

type MainNavItem = {
  title: string;
  url: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
  isActive?: (pathname: string) => boolean;
};

const mainItems: MainNavItem[] = [
  {
    title: "My Reports",
    url: "/my-reports",
    icon: FileText,
    isActive: (pathname) =>
      pathname === "/my-reports" || 
      pathname === "/" || 
      pathname === "/home" || 
      pathname === "/reports" || 
      pathname === "/dashboards" ||
      pathname.startsWith("/d/"),
  },
  {
    title: "Partners",
    url: "/partners",
    icon: Building2,
  },
  {
    title: "Guide",
    url: "/guide",
    icon: BookOpen,
    isActive: (pathname) => pathname.startsWith("/guide"),
  },
];

const adminSections = [
  {
    label: "Content Management",
    items: [
      { title: "Featured Content", url: "/admin/featured-content", icon: Star },
      { title: "Advertisements", url: "/admin/advertisements", icon: Megaphone },
      { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
      { title: "SEO Management", url: "/admin/seo", icon: Sparkles },
    ],
  },
  {
    label: "Report System",
    items: [
      { title: "Report Types", url: "/admin/report-types", icon: FileCode2 },
      { title: "Report Management", url: "/admin/reports", icon: FileText },
      { title: "Report Health & Stuck", url: "/admin/report-health", icon: AlertTriangle },
      { title: "Report Costs", url: "/admin/report-costs", icon: DollarSign },
      { title: "Report Cache", url: "/admin/report-cache", icon: Database },
    ],
  },
  {
    label: "Wizards & Components",
    items: [
      { title: "Report Studio", url: "/report-studio", icon: Sparkles },
      { title: "Wizard Management", url: "/admin/custom-wizards", icon: Wand2 },
      { title: "Wizard Marketplace", url: "/admin/wizard-marketplace", icon: Store },
      { title: "Component Library", url: "/admin/component-library", icon: Package },
    ],
  },
    {
      label: "Design System",
      items: [
        { title: "Design System", url: "/admin/design-system", icon: Palette },
        { title: "Oxford Reports Theme", url: "/admin/oxford-reports", icon: FileText },
        { title: "AI Model Routing", url: "/admin/ai-model-routing", icon: Cpu },
      { title: "Chart System", url: "/admin/chart-system", icon: PieChart },
      { title: "Bento Layout", url: "/admin/bento-management", icon: LayoutGrid },
      { title: "Dashboard Customizer", url: "/admin/dashboard-customizer", icon: Layout },
    ],
  },
  {
    label: "Content Engine",
    items: [
      { title: "Master Prompts", url: "/admin/prompts", icon: MessageSquareText },
      { title: "Prompt Analytics", url: "/admin/prompt-analytics", icon: BarChart3 },
      { title: "A/B Testing", url: "/admin/prompt-experiments", icon: FlaskConical },
      { title: "Compare Versions", url: "/admin/prompt-comparison", icon: ArrowLeftRight },
      { title: "Control Frames", url: "/admin/control-frames", icon: Frame },
      { title: "Reference Sources", url: "/admin/reference-sources", icon: LinkIcon },
    ],
  },
  {
    label: "User & Partner Management",
    items: [
      { title: "User Approvals", url: "/admin/users", icon: ShieldCheck },
      { title: "Partner Management", url: "/admin/partners", icon: Building2 },
    ],
  },
  {
    label: "System",
    items: [
      { title: "App Settings", url: "/admin/settings", icon: Settings },
      { title: "Email Management", url: "/admin/email-management", icon: Mail },
      { title: "Guide Management", url: "/admin/guide-management", icon: BookOpen },
      { title: "Admin Tools", url: "/admin/tools", icon: Wrench },
      { title: "Test Bot", url: "/test-bot", icon: TestTube },
      { title: "Edge Function Errors", url: "/admin/edge-function-errors", icon: AlertTriangle },
    ],
  },
];

export function AppSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin } = useDashboardAuth();
  const hasAdminAccess = Boolean(isAdmin);

  const handleSignOut = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      navigate("/auth");
      return;
    }
    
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

  // Helper to check if any item in a section is currently active
  const isSectionActive = (items: { url: string }[]) => {
    return items.some(item => location.pathname.startsWith(item.url));
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems
                .filter((item) => item.title !== "Guide") // Hide Guide for now
                .map((item) => {
                const navLinkProps = item.exact ? { end: true } : {};
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <NavLink
                        to={item.url}
                        {...navLinkProps}
                        className={({ isActive }) =>
                          getNavCls({
                            isActive:
                              isActive ||
                              Boolean(item.isActive?.(location.pathname)),
                          })
                        }
                      >
                        <item.icon />
                        <span>{item.title}</span>
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {hasAdminAccess && adminSections.map((section) => {
          return (
            <Collapsible key={section.label} defaultOpen={true}>
              <SidebarGroup>
                <CollapsibleTrigger asChild>
                  <SidebarGroupLabel className="cursor-pointer hover:bg-accent/50">
                    {section.label}
                  </SidebarGroupLabel>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {section.items.map((item) => (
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
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          );
        })}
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
