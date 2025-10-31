import { DashboardLayout } from "@/components/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ManualVetoQueue,
  PartnerAdminTable,
  PartnerCreateDialog,
  PartnerWeightingSettings,
} from "@/features/admin/partners";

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
        <Tabs defaultValue="listings" className="space-y-6">
          <TabsList className="w-full md:w-auto">
            <TabsTrigger value="listings">Listings</TabsTrigger>
            <TabsTrigger value="weighting">Partner weighting</TabsTrigger>
            <TabsTrigger value="veto">Manual veto queue</TabsTrigger>
          </TabsList>
          <TabsContent value="listings" className="space-y-6 pt-4">
            <PartnerAdminTable />
          </TabsContent>
          <TabsContent value="weighting" className="pt-4">
            <PartnerWeightingSettings />
          </TabsContent>
          <TabsContent value="veto" className="pt-4">
            <ManualVetoQueue />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AdminPartners;
