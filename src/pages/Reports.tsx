import { Link } from "react-router-dom";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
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
        <div>
          <Button asChild>
            <Link to="/reports/build">Launch report builder</Link>
          </Button>
        </div>
        <ReportsTable />
      </div>
    </DashboardLayout>
  );
};

export default Reports;
