import { DashboardLayout } from "@/components/DashboardLayout";
import { ReportTypesTable } from "@/features/admin/report-types";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

export default function AdminReportTypes() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <ReportTypesTable />
      </div>
    </DashboardLayout>
  );
}
