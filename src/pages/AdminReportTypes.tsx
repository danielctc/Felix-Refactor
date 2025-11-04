import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { ReportTypesTable } from "@/features/admin/report-types";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

function AdminReportTypesContent() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
    <DashboardPage
      title="Report Types"
      description="Manage report type configurations"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Report Types" },
      ]}
    >
      <ReportTypesTable />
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
