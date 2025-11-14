import { useDashboardAuth } from "@/features/dashboards/auth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, Settings } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function UserProfileButton() {
  const { user, session } = useDashboardAuth();
  const navigate = useNavigate();

  const getInitials = () => {
    if (!user && !session?.user) return "?";
    
    const email = user?.email || session?.user?.email || "";
    const metadata = user?.user_metadata || session?.user?.user_metadata || {};
    const firstName = metadata.first_name || metadata.firstName || "";
    const lastName = metadata.last_name || metadata.lastName || "";

    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    
    if (firstName) {
      return firstName.substring(0, 2).toUpperCase();
    }

    if (email) {
      return email.substring(0, 2).toUpperCase();
    }

    return "?";
  };

  const getFullName = () => {
    const metadata = user?.user_metadata || session?.user?.user_metadata || {};
    const firstName = metadata.first_name || metadata.firstName || "";
    const lastName = metadata.last_name || metadata.lastName || "";
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    return "User";
  };

  const handleSignOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success("Signed out successfully");
      navigate("/auth");
    } catch (error: any) {
      toast.error("Failed to sign out: " + error.message);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="relative h-9 w-9 rounded-full bg-[hsl(45_100%_50%)] hover:bg-[hsl(45_100%_45%)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[hsl(45_100%_50%)] focus:ring-offset-2"
          aria-label="User profile menu"
        >
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-transparent text-black font-semibold text-sm">
              {getInitials()}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 bg-popover border-border">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {getFullName()}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {user?.email || session?.user?.email || "No email"}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/settings")} className="cursor-pointer">
          <Settings className="mr-2 h-4 w-4" />
          <span>Settings</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" />
          <span>Sign out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
