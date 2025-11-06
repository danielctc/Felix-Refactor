import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { QuickStartTemplatesTable } from "@/features/admin/quick-start-templates";

function AdminQuickStartTemplatesContent() {
  const { isAdmin, loading } = useDashboardAuth();

  return (
    <DashboardPage
      title="Quick Start Templates"
      description="Manage quick start template configurations"
      breadcrumbs={[
        { label: "Admin", href: "/home" },
        { label: "Quick Start Templates" },
      ]}
    >
      {!loading && !isAdmin ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Access denied. Admin privileges required.</p>
        </div>
      ) : (
        <QuickStartTemplatesTable />
      )}
    </DashboardPage>
  );
}

export default function AdminQuickStartTemplates() {
  return (
    <DashboardLayout>
      <AdminQuickStartTemplatesContent />
    </DashboardLayout>
  );
}
