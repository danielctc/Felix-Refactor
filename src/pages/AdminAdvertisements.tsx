import { DashboardLayout } from "@/components/DashboardLayout";
import { AdvertisementsTable } from "@/features/admin/advertisements";

const AdminAdvertisements = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Advertisements</h1>
          <p className="text-muted-foreground">
            Manage ad placements, scheduling, and delivery performance.
          </p>
        </div>
        <AdvertisementsTable />
      </div>
    </DashboardLayout>
  );
};

export default AdminAdvertisements;
