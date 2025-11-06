import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { QuickStartTemplatesTable } from "@/features/admin/quick-start-templates";

export default function AdminQuickStartTemplates() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Quick Start Templates"
        description="Manage quick start template configurations"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Quick Start Templates" },
        ]}
      >
        <QuickStartTemplatesTable />
      </DashboardPage>
    </DashboardLayout>
  );
}
