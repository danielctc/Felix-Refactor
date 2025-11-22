import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { AdminPremiumToggleTable, AdminUsersTable } from "@/features/admin/users";

const AdminUsers = () => {
  return (
    <DashboardLayout>
      <DashboardPage
        title="User approvals"
        description="Review new sign-ups and control their access status."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "User approvals" },
        ]}
      >
        <div className="space-y-6">
          <AdminPremiumToggleTable />
          <AdminUsersTable />
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminUsers;
