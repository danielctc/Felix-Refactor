import { DashboardLayout } from "@/components/DashboardLayout";
import { PartnersGrid } from "@/features/partners";

const Partners = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Partners</h1>
          <p className="text-muted-foreground">
            Manage partner listings, tiers, and verification levels.
          </p>
        </div>
        <PartnersGrid />
      </div>
    </DashboardLayout>
  );
};

export default Partners;
