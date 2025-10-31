import { DashboardLayout } from "@/components/DashboardLayout";
import { PromptsTable } from "@/features/admin/prompts";

const AdminPrompts = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Prompt management</h1>
          <p className="text-muted-foreground">
            Review prompt versions, manage activation, and trigger test builds directly from the admin
            console.
          </p>
        </div>
        <PromptsTable />
      </div>
    </DashboardLayout>
  );
};

export default AdminPrompts;
