import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TierLimitsTable, 
  UsageAlertsTable, 
  UsageAnalytics, 
  UserCreditsTable 
} from "@/features/admin/usage";
import { BarChart3, Users, Settings, Bell } from "lucide-react";

export default function AdminUsageManagement() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Usage Management"
        description="Monitor and control user credit usage across subscription tiers"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Usage Management" },
        ]}
      >
        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="tiers" className="gap-2">
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">Tier Limits</span>
            </TabsTrigger>
            <TabsTrigger value="alerts" className="gap-2">
              <Bell className="h-4 w-4" />
              <span className="hidden sm:inline">Alerts</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="analytics">
            <UsageAnalytics />
          </TabsContent>

          <TabsContent value="users">
            <UserCreditsTable />
          </TabsContent>

          <TabsContent value="tiers">
            <TierLimitsTable />
          </TabsContent>

          <TabsContent value="alerts">
            <UsageAlertsTable />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
