import { useQuery } from "@tanstack/react-query";
import { Loader2, AlertCircle } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { PartnersGrid } from "@/features/partners";
import { QuickStatsCard } from "@/components/report-studio";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { supabase } from "@/integrations/supabase/client";

export default function Partners() {
  const { isAdmin, loading } = useRequireAdmin();
  const { data: partners } = useQuery({
    queryKey: ["partners"],
    queryFn: async () => {
      const { data } = await supabase
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .order("name");
      return data || [];
    },
  });

  const stats = [
    {
      label: "Total Partners",
      value: partners?.length || 0,
    },
    {
      label: "Sponsored",
      value: partners?.filter(p => p.sponsored).length || 0,
    },
    {
      label: "Pending Veto",
      value: partners?.filter(p => p.manual_veto_required).length || 0,
    },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don't have permission to view this page.
          </AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Partners"
        description="Manage partner organisations and sponsorships."
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main content */}
          <div className="lg:col-span-8">
            <PartnersGrid />
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <QuickStatsCard title="Partner Overview" stats={stats} />
            
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Partner Tiers</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="font-medium">Platinum</p>
                  <p className="text-muted-foreground text-xs">Highest priority in recommendations</p>
                </div>
                <div>
                  <p className="font-medium">Gold</p>
                  <p className="text-muted-foreground text-xs">Enhanced visibility and placement</p>
                </div>
                <div>
                  <p className="font-medium">Silver</p>
                  <p className="text-muted-foreground text-xs">Standard partner benefits</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Sponsored Placement</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Sponsored partners receive priority placement in reports and are marked with a sponsor badge for transparency.
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
