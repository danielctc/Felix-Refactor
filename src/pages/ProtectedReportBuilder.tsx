import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import ReportBuilder from "./ReportBuilder";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

export default function ProtectedReportBuilder() {
  const navigate = useNavigate();

  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["admin-check"],
    queryFn: async () => {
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
      navigate("/reports/new");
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
              This page is only accessible to administrators. You'll be redirected to the report wizard.
            </AlertDescription>
          </Alert>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return <ReportBuilder />;
}
