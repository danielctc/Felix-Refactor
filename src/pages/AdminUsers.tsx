import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { AdminUsersTable } from "@/features/admin/users";

const AdminUsers = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="User approvals"
        description="Review new sign-ups and control their access status."
      >
        <AdminUsersTable />
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminUsers;
