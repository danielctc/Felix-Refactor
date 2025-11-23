import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmailTemplateManager } from "@/components/email/EmailTemplateManager";
import { EmailSettingsManager } from "@/components/email/EmailSettingsManager";
import { Settings, Mail } from "lucide-react";

export default function EmailManagement() {
  return (
    <DashboardLayout>
      <DashboardPage
        title="Email Management"
        description="Manage email templates and notification settings"
        breadcrumbs={[
          { label: "Admin" },
          { label: "Email Management" },
        ]}
      >
        <Tabs defaultValue="templates" className="space-y-6">
          <TabsList>
            <TabsTrigger value="templates">
              <Mail className="w-4 h-4 mr-2" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="templates">
            <EmailTemplateManager />
          </TabsContent>

          <TabsContent value="settings">
            <EmailSettingsManager />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
