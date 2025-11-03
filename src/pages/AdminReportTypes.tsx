import { DashboardLayout } from "@/components/DashboardLayout";
import { ReportTypesTable } from "@/features/admin/report-types";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

function AdminReportTypesContent() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
    <div className="container mx-auto py-8">
      <ReportTypesTable />
    </div>
  );
}

export default function AdminReportTypes() {
  return (
    <DashboardLayout>
      <AdminReportTypesContent />
    </DashboardLayout>
  );
}
