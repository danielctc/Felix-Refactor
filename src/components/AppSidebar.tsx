import { type ComponentType } from "react";
import {
  GaugeCircle,
  LayoutDashboard,
  FileText,
  Settings,
  LogOut,
  ShieldCheck,
  Palette,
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
  Image as ImageIcon,
  LayoutGrid,
  Star,
  Layout,
  Wand2,
  Package,
  Store,
  AlertTriangle,
  ArrowLeftRight,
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
    title: "Overview",
    url: "/home",
    icon: GaugeCircle,
    exact: true,
  },
  {
    title: "Dashboards",
    url: "/dashboards",
    icon: LayoutDashboard,
    isActive: (pathname) =>
      pathname === "/dashboards" || pathname.startsWith("/d/"),
  },
  {
    title: "Partners",
    url: "/partners",
    icon: Building2,
  },
];

const adminSections = [
  {
    label: "User & Content",
    items: [
      { title: "User approvals", url: "/admin/users", icon: ShieldCheck },
      { title: "Reports Management", url: "/admin/reports", icon: FileText },
      { title: "Featured Content", url: "/admin/featured-content", icon: Star },
      { title: "Advertisements", url: "/admin/advertisements", icon: Megaphone },
      { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Reports & Wizards",
    items: [
      { title: "Report Types", url: "/admin/report-types", icon: FileCode2 },
      { title: "Report Costs", url: "/admin/report-costs", icon: DollarSign },
      { title: "Wizard Management", url: "/admin/custom-wizards", icon: Wand2 },
      { title: "Wizard Marketplace", url: "/admin/wizard-marketplace", icon: Store },
      { title: "Component Library", url: "/admin/component-library", icon: Package },
    ],
  },
  {
    label: "Content Configuration",
    items: [
      { title: "Master Prompts", url: "/admin/prompts", icon: MessageSquareText },
      { title: "Prompt Analytics", url: "/admin/prompt-analytics", icon: BarChart3 },
      { title: "A/B Testing", url: "/admin/prompt-experiments", icon: FlaskConical },
      { title: "Compare Versions", url: "/admin/prompt-comparison", icon: ArrowLeftRight },
      { title: "Report Health", url: "/admin/report-health", icon: AlertTriangle },
      { title: "Stuck Reports", url: "/admin/stuck-reports", icon: AlertTriangle },
      { title: "Control Frames", url: "/admin/control-frames", icon: Frame },
      { title: "Reference Sources", url: "/admin/reference-sources", icon: LinkIcon },
      { title: "Partner Management", url: "/admin/partners", icon: Building2 },
    ],
  },
  {
    label: "Design & Layout",
    items: [
      { title: "Design system", url: "/admin/design-system", icon: Palette },
      { title: "Chart system", url: "/admin/chart-system", icon: PieChart },
      { title: "Bento Management", url: "/admin/bento-management", icon: LayoutGrid },
      { title: "Bento Images", url: "/admin/bento-images", icon: ImageIcon },
      { title: "Dashboard Customizer", url: "/admin/dashboard-customizer", icon: Layout },
    ],
  },
  {
    label: "Testing & Development",
    items: [
      { title: "Perplexity Charts", url: "/admin/perplexity-test", icon: FlaskConical },
      { title: "Adoption Curves", url: "/test-adoption-curves", icon: FlaskConical },
      { title: "Enrichment Service", url: "/test-enrichment-service", icon: FlaskConical },
      { title: "Phase 15 System", url: "/test-phase15-system", icon: FlaskConical },
    ],
  },
  {
    label: "System & Tools",
    items: [
      { title: "SEO Management", url: "/admin/seo", icon: Sparkles },
      { title: "App Settings", url: "/admin/settings", icon: Settings },
      { title: "Tools", url: "/admin/tools", icon: Wrench },
      { title: "Report Cache", url: "/admin/report-cache", icon: Database },
      { title: "Edge Function Errors", url: "/admin/edge-function-errors", icon: AlertTriangle },
      { title: "Generate Placeholders", url: "/admin/generate-placeholder-images", icon: Sparkles },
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

  return (
    <Sidebar collapsible="icon">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => {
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
        {hasAdminAccess && adminSections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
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
          </SidebarGroup>
        ))}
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
