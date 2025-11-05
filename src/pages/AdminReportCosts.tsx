import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { ReportCostsTable } from "@/features/admin/report-costs";

function AdminReportCostsContent() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
    <DashboardPage
      title="Report Credit Costs"
      description="Configure credit costs for each report type and detail level"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Report Costs" },
      ]}
    >
      <ReportCostsTable />
    </DashboardPage>
  );
}

export default function AdminReportCosts() {
  return (
    <DashboardLayout>
      <AdminReportCostsContent />
    </DashboardLayout>
  );
}
