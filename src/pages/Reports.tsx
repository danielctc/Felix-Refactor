import { Link } from "react-router-dom";
import { FileText, TrendingUp, Clock } from "lucide-react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReportsGrid, useReports } from "@/features/reports";
import { ReportTypeLegend, QuickStatsCard } from "@/components/report-studio";
import { AdSlot } from "@/features/advertisements/AdSlot";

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
            
            {/* Advertisement Block */}
            <AdSlot placement="sidebar-medium" />
            
            {/* Featured Image Block */}
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                <div className="relative h-64 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center space-y-2 p-6">
                      <h3 className="text-lg font-semibold">Featured Content</h3>
                      <p className="text-sm text-muted-foreground">
                        Discover insights and analytics
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default Reports;
