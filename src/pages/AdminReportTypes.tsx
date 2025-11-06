import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { ReportTypesTable } from "@/features/admin/report-types";

function AdminReportTypesContent() {
  const { isAdmin, loading } = useDashboardAuth();

  return (
    <DashboardPage
      title="Report Types"
      description="Manage report type configurations"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Report Types" },
      ]}
    >
      {!loading && !isAdmin ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Access denied. Admin privileges required.</p>
        </div>
      ) : (
        <ReportTypesTable />
      )}
    </DashboardPage>
  );
}

export default function AdminReportTypes() {
  return (
    <DashboardLayout>
      <AdminReportTypesContent />
    </DashboardLayout>
  );
}
