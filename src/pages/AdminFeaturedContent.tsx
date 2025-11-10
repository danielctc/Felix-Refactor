import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { FeaturedContentManager } from "@/features/admin/featured-content";

const AdminFeaturedContent = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Featured Content"
        description="Manage the featured content block displayed on the Reports page"
      >
        <div className="max-w-2xl">
          <FeaturedContentManager />
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminFeaturedContent;
