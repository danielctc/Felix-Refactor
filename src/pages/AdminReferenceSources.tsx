import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { ReferenceSourcesTable } from "@/features/admin/reference-sources";

function AdminReferenceSourcesContent() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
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
  );
}

export default function AdminReferenceSources() {
  return (
    <DashboardLayout>
      <AdminReferenceSourcesContent />
    </DashboardLayout>
  );
}
