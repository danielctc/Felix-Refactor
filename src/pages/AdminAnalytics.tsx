import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { AnalyticsDashboard } from "@/features/admin/analytics";

const AdminAnalytics = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Analytics"
        description="Track platform events, user activity, and usage patterns"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Analytics" },
        ]}
      >
        <AnalyticsDashboard />
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminAnalytics;
