import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, X } from "lucide-react";
import { BentoComponent } from "./hooks";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ComponentLibraryPanelProps {
  onAddComponent: (componentId: string) => void;
  onClose: () => void;
  existingComponentIds: string[];
}

const AVAILABLE_COMPONENTS = [
  { id: "dashboard-hero", label: "Dashboard Hero", contentType: "hero", gridSpan: "md:col-span-6 lg:col-span-7 lg:row-span-2" },
  { id: "hero-artwork", label: "Hero Artwork", contentType: "media", gridSpan: "md:col-span-6 lg:col-span-5 lg:row-span-2" },
  { id: "quick-actions", label: "Quick Actions", contentType: "actions", gridSpan: "md:col-span-6 lg:col-span-7 lg:row-span-2" },
  { id: "secondary-image", label: "Secondary Image", contentType: "media", gridSpan: "md:col-span-6 lg:col-span-5" },
  { id: "analyst-picks", label: "Analyst Pick Reports", contentType: "reports", gridSpan: "md:col-span-6 lg:col-span-7" },
  { id: "community-picks", label: "Community Pick Reports", contentType: "reports", gridSpan: "md:col-span-6 lg:col-span-7" },
  { id: "recent-reports", label: "Recent Reports", contentType: "reports", gridSpan: "md:col-span-6 lg:col-span-7" },
  { id: "partner-spotlight", label: "Partner Spotlight Ad", contentType: "advertisement", gridSpan: "md:col-span-6 lg:col-span-5" },
  { id: "analytics-snapshot", label: "Analytics Snapshot", contentType: "analytics", gridSpan: "md:col-span-6 lg:col-span-12" },
  { id: "featured-content", label: "Featured Content", contentType: "hero", gridSpan: "md:col-span-6 lg:col-span-6" },
  { id: "partners-grid", label: "Partners Grid", contentType: "partners", gridSpan: "md:col-span-12" },
];

export function ComponentLibraryPanel({
  onAddComponent,
  onClose,
  existingComponentIds,
}: ComponentLibraryPanelProps) {
  return (
    <Card className="fixed left-4 top-20 w-72 shadow-2xl z-50 bg-card/95 backdrop-blur">
      <div className="p-4 border-b flex items-center justify-between">
        <h3 className="font-semibold">Add Component</h3>
        <Button size="sm" variant="ghost" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>
      
      <ScrollArea className="h-[600px]">
        <div className="p-4 space-y-2">
          {AVAILABLE_COMPONENTS.map((comp) => {
            const isAdded = existingComponentIds.includes(comp.id);
            return (
              <Button
                key={comp.id}
                variant={isAdded ? "outline" : "default"}
                size="sm"
                onClick={() => !isAdded && onAddComponent(comp.id)}
                disabled={isAdded}
                className="w-full justify-start text-left"
              >
                {isAdded ? "✓" : <Plus className="h-4 w-4 mr-2" />}
                <div className="flex flex-col items-start">
                  <span className="font-medium">{comp.label}</span>
                  <span className="text-xs text-muted-foreground">{comp.contentType}</span>
                </div>
              </Button>
            );
          })}
        </div>
      </ScrollArea>
    </Card>
  );
}
