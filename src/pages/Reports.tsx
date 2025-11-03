import { Link } from "react-router-dom";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { ReportsGrid } from "@/features/reports";

const Reports = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Reports"
        description="Browse generated report files and inspect their delivery status."
        className="reports-page"
        actions={(
          <Button asChild>
            <Link to="/reports/build">Launch report builder</Link>
          </Button>
        )}
      >
        <ReportsGrid />
      </DashboardPage>
    </DashboardLayout>
  );
};

export default Reports;
