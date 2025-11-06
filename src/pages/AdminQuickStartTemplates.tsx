import { DashboardLayout } from "@/components/DashboardLayout";
import { QuickStartTemplatesTable } from "@/features/admin/quick-start-templates";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

function AdminQuickStartTemplatesContent() {
  const { loading } = useRequireAdmin();

  if (loading) {
    return null;
  }

  return (
    <div className="container mx-auto py-8">
      <QuickStartTemplatesTable />
    </div>
  );
}

export default function AdminQuickStartTemplates() {
  return (
    <DashboardLayout>
      <AdminQuickStartTemplatesContent />
    </DashboardLayout>
  );
}
