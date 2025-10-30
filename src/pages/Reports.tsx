import { DashboardLayout } from "@/components/DashboardLayout";
import { ReportsTable } from "@/features/reports";

const Reports = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="text-muted-foreground">
            Browse generated report files and inspect their delivery status.
          </p>
        </div>
        <ReportsTable />
      </div>
    </DashboardLayout>
  );
};

export default Reports;
