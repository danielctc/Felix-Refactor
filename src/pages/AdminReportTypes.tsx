import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { ReportTypesTable } from "@/features/admin/report-types";

export default function AdminReportTypes() {
  return (
    <DashboardLayout>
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
    </DashboardLayout>
  );
}
