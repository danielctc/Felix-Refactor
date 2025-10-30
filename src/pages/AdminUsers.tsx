import { DashboardLayout } from "@/components/DashboardLayout";
import { AdminUsersTable } from "@/features/admin/users";

const AdminUsers = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">User approvals</h1>
        <p className="text-muted-foreground">
          Review new sign-ups and control their access status.
        </p>
        <AdminUsersTable />
      </div>
    </DashboardLayout>
  );
};

export default AdminUsers;
