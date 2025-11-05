import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { ReferenceSourcesTable } from "@/features/admin/reference-sources";

export default function AdminReferenceSources() {
  useRequireAdmin();

  return (
    <DashboardLayout>
      <DashboardPage
        title="Reference Sources"
        description="Manage reference URLs that are automatically included in report context"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Reference Sources" },
        ]}
      >
        <ReferenceSourcesTable />
      </DashboardPage>
    </DashboardLayout>
  );
}
