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
      >
        <Tabs defaultValue="listings" className="space-y-6">
          <TabsList className="w-full md:w-auto">
            <TabsTrigger value="listings">Listings</TabsTrigger>
            <TabsTrigger value="import">Bulk import</TabsTrigger>
            <TabsTrigger value="weighting">Partner weighting</TabsTrigger>
            <TabsTrigger value="veto">Manual veto queue</TabsTrigger>
          </TabsList>
          <TabsContent value="listings" className="space-y-6 pt-4">
            <PartnerAdminTable />
          </TabsContent>
          <TabsContent value="import" className="pt-4">
            <PartnerBulkImport />
          </TabsContent>
          <TabsContent value="weighting" className="pt-4">
            <PartnerWeightingSettings />
          </TabsContent>
          <TabsContent value="veto" className="pt-4">
            <ManualVetoQueue />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminPartners;
