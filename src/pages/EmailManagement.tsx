import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmailTemplateManager } from "@/components/email/EmailTemplateManager";
import { EmailSettingsManager } from "@/components/email/EmailSettingsManager";
import { Settings, Mail } from "lucide-react";

export default function EmailManagement() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Email Management</h1>
          <p className="text-muted-foreground">
            Manage email templates and notification settings
          </p>
        </div>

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
      </div>
    </div>
  );
}
