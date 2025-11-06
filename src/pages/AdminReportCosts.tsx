import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { ReportCostsTable } from "@/features/admin/report-costs";

export default function AdminReportCosts() {
  return (
    <DashboardLayout>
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
    </DashboardLayout>
  );
}
