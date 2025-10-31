import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardQuickActions } from "@/components/DashboardQuickActions";

const Index = () => {
  return (
    <DashboardLayout>
      <div className="space-y-10">
        <DashboardHero />
        <DashboardQuickActions />
      </div>
    </DashboardLayout>
  );
};

export default Index;
