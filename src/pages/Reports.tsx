import { Link } from "react-router-dom";
import { FileText, TrendingUp, Clock, Layout } from "lucide-react";
import { useEffect } from "react";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReportsGrid, useReports } from "@/features/reports";
import { ReportTypeLegend, QuickStatsCard } from "@/components/report-studio";
import { AdSlot } from "@/features/advertisements/AdSlot";
import { 
  useActiveFeaturedContent,
  useTrackFeaturedContentView,
  useTrackFeaturedContentClick 
} from "@/features/admin/featured-content";

const Reports = () => {
  const { data: reports } = useReports();
  const { data: featuredContent } = useActiveFeaturedContent();
  const trackView = useTrackFeaturedContentView();
  const trackClick = useTrackFeaturedContentClick();

  // Track view when featured content is displayed
  useEffect(() => {
    if (featuredContent?.id) {
      trackView.mutate(featuredContent.id);
    }
  }, [featuredContent?.id]);

  const handleFeaturedClick = () => {
    if (featuredContent?.id) {
      trackClick.mutate(featuredContent.id);
    }
    
    // Open link in new window if URL is provided
    if (featuredContent?.link_url) {
      window.open(featuredContent.link_url, '_blank', 'noopener,noreferrer');
    }
  };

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
          <Button asChild variant="outline-hero">
            <Link to="/reports/templates">
              <Layout className="mr-2 h-4 w-4 text-warning" />
              Browse Templates
            </Link>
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
            
            {/* Featured Content Block */}
            {featuredContent && featuredContent.is_active && (
              <Card 
                className={`overflow-hidden transition-transform ${featuredContent.link_url ? 'cursor-pointer hover-scale' : ''}`}
                onClick={featuredContent.link_url ? handleFeaturedClick : undefined}
              >
                <CardContent className="p-0">
                  {featuredContent.media_type === 'video' && featuredContent.video_url ? (
                    <div className="relative h-64">
                      <video
                        src={featuredContent.video_url}
                        className="h-full w-full object-cover"
                        autoPlay
                        loop
                        muted
                        playsInline
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end pointer-events-none">
                        <div className="p-6 space-y-1 text-white">
                          <h3 className="text-lg font-semibold">{featuredContent.title}</h3>
                          <p className="text-sm">{featuredContent.description}</p>
                        </div>
                      </div>
                    </div>
                  ) : featuredContent.image_url ? (
                    <div className="relative h-64">
                      <img
                        src={featuredContent.image_url}
                        alt={featuredContent.title}
                        className="h-full w-full object-cover animate-fade-in"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
                        <div className="p-6 space-y-1 text-white">
                          <h3 className="text-lg font-semibold">{featuredContent.title}</h3>
                          <p className="text-sm">{featuredContent.description}</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="relative h-64 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center space-y-2 p-6">
                          <h3 className="text-lg font-semibold">{featuredContent.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {featuredContent.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default Reports;
