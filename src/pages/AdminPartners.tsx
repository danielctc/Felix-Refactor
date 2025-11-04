import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ManualVetoQueue,
  PartnerAdminTable,
  PartnerCreateDialog,
  PartnerWeightingSettings,
  PartnerBulkImport,
} from "@/features/admin/partners";

const AdminPartners = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Partner management"
        description="Add partners, upload their logos, and keep listings current for the workspace."
        actions={<PartnerCreateDialog />}
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Partners" },
        ]}
      >
        <Tabs defaultValue="listings" className="space-y-6">
...
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminPartners;
