import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { AdvertisementsTable } from "@/features/admin/advertisements";

const AdminAdvertisements = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Advertisements"
        description="Manage ad placements, scheduling, and delivery performance."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Advertisements" },
        ]}
      >
        <AdvertisementsTable />
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminAdvertisements;
