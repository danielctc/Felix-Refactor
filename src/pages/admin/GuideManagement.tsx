import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GuideSectionManager } from "@/components/guide/GuideSectionManager";
import { GuidePageManager } from "@/components/guide/GuidePageManager";
import { BookOpen, Layers } from "lucide-react";

export default function GuideManagement() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <DashboardLayout>
      <DashboardPage
        title="Guide Management"
        description="Create and manage documentation sections and pages"
        breadcrumbs={[
          { label: "Admin" },
          { label: "Guide Management" },
        ]}
      >
        <Tabs defaultValue="sections" className="space-y-6">
          <TabsList>
            <TabsTrigger value="sections" className="flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Sections
            </TabsTrigger>
            <TabsTrigger value="pages" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Pages
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sections" className="space-y-6">
            <GuideSectionManager onUpdate={() => setRefreshKey(prev => prev + 1)} />
          </TabsContent>

          <TabsContent value="pages" className="space-y-6">
            <GuidePageManager key={refreshKey} />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
