import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  GaugeCircle,
  LayoutDashboard,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { getSupabaseClient } from "@/lib/supabase-safe";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const mainItems = [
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
    isActive: (pathname: string) =>
      pathname === "/dashboards" || pathname.startsWith("/d/"),
  },
  {
    title: "Reports",
    url: "/reports",
    icon: FileText,
  },
];

export function BurgerMenu() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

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
    setOpen(false);
  };

  const getNavCls = (isActive: boolean) =>
    cn(
      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
      isActive
        ? "bg-accent text-accent-foreground"
        : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
    );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-10 w-10">
          <Menu className="h-5 w-5 text-[hsl(45_100%_50%)]" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0 bg-[hsl(45_100%_50%)]">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-black/20 p-4">
            <h2 className="text-lg font-semibold text-black">Menu</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              className="h-8 w-8 hover:bg-black/10"
            >
              <X className="h-4 w-4 text-black" />
            </Button>
          </div>
          
          <nav className="flex-1 space-y-1 p-4">
            {mainItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.exact
                  ? location.pathname === item.url
                  : item.isActive
                  ? item.isActive(location.pathname)
                  : location.pathname.startsWith(item.url);

              return (
                <NavLink
                  key={item.title}
                  to={item.url}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-black/20 text-black"
                      : "text-black/70 hover:bg-black/10 hover:text-black"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.title}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="border-t border-black/20 p-4 space-y-1">
            <NavLink
              to="/settings"
              onClick={() => setOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-black/20 text-black"
                  : "text-black/70 hover:bg-black/10 hover:text-black"
              )}
            >
              <Settings className="h-5 w-5" />
              <span>Settings</span>
            </NavLink>
            
            <button
              onClick={handleSignOut}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors w-full text-left",
                "text-black/70 hover:bg-black/10 hover:text-black"
              )}
            >
              <LogOut className="h-5 w-5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
