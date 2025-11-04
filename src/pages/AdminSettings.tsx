import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

// AdminSettings page is temporarily disabled due to missing database features
// (control_frame_templates table and app_settings columns don't exist yet)

const AdminSettings = () => {
  const { loading, isAdmin } = useRequireAdmin({ redirectTo: "/home" });

  if (loading) {
    return null;
  }

  if (!isAdmin) {
    return null;
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Settings"
        description="Configure application settings"
      >
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Feature Temporarily Unavailable</AlertTitle>
          <AlertDescription>
            The admin settings page is currently disabled due to missing database schema.
            This feature requires:
            <ul className="mt-2 list-disc list-inside">
              <li>control_frame_templates table</li>
              <li>default_prompt_version column on app_settings</li>
              <li>default_control_frame_template_id column on app_settings</li>
            </ul>
          </AlertDescription>
        </Alert>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminSettings;
