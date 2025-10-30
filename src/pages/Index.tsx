import { DashboardLayout } from "@/components/DashboardLayout";
import { IconShowcase } from "@/components/IconShowcase";

const Index = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Technology Report</h1>
            <p className="text-muted-foreground">
              Mock report showcasing technology icons and capabilities
            </p>
          </div>
        </div>

        <IconShowcase />
      </div>
    </DashboardLayout>
  );
};

export default Index;
