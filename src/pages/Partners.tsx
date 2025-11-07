import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { getSupabaseClient } from "@/lib/supabase-safe";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { PartnersGrid } from "@/features/partners";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

const Partners = () => {
  const navigate = useNavigate();

  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["admin-check-partners"],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) return false;
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);

      return roles?.some(r => r.role === "admin" || r.role === "superadmin") ?? false;
    },
  });

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      navigate("/home");
    }
  }, [isAdmin, isLoading, navigate]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Loading..." description="Checking permissions">
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <DashboardPage title="Access Denied" description="Admin access required">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle>Admin Access Required</AlertTitle>
            <AlertDescription>
              This page is only accessible to administrators.
            </AlertDescription>
          </Alert>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Partners</h1>
          <p className="text-muted-foreground">
            Manage partner listings, tiers, and verification levels.
          </p>
        </div>
        <PartnersGrid />
      </div>
    </DashboardLayout>
  );
};

export default Partners;
