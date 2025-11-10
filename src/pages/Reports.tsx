import { Link } from "react-router-dom";
import { FileText, TrendingUp, Clock } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { ReportsGrid, useReports } from "@/features/reports";
import { ReportTypeLegend, QuickStatsCard } from "@/components/report-studio";

const Reports = () => {
  const { data: reports } = useReports();

  const stats = [
    {
      label: "Total Reports",
      value: reports?.length || 0,
      icon: FileText,
    },
    {
      label: "This Week",
      value: reports?.filter(r => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return new Date(r.created_at) > weekAgo;
      }).length || 0,
      icon: TrendingUp,
    },
    {
      label: "In Progress",
      value: reports?.filter(r => r.file_status === 'pending').length || 0,
      icon: Clock,
    },
  ];

  return (
    <DashboardLayout>
      <DashboardPage
        title="Reports"
        description="Browse generated report files and inspect their delivery status."
        className="reports-page"
        actions={(
          <Button asChild>
            <Link to="/reports/new">Launch report builder</Link>
          </Button>
        )}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main content */}
          <div className="lg:col-span-8">
            <ReportsGrid />
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 space-y-6">
            <QuickStatsCard title="Quick Stats" stats={stats} />
            <ReportTypeLegend />
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default Reports;
