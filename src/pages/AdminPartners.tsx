import { DashboardLayout } from "@/components/DashboardLayout";
import { PartnerCreateDialog } from "@/features/admin/partners";
import { PartnersGrid } from "@/features/partners";

const AdminPartners = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold">Partner management</h1>
            <p className="text-muted-foreground">
              Add partners, upload their logos, and keep listings current for the workspace.
            </p>
          </div>
          <PartnerCreateDialog />
        </div>
        <PartnersGrid />
      </div>
    </DashboardLayout>
  );
};

export default AdminPartners;
