import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import type { ReportBentoComponent } from "./types";
import { ChangeEvent } from "react";

interface ComponentConfigPanelProps {
  component: ReportBentoComponent | null;
  onUpdate: (updates: Partial<ReportBentoComponent>) => void;
  onClose: () => void;
}

export function ComponentConfigPanel({
  component,
  onUpdate,
  onClose,
}: ComponentConfigPanelProps) {
  if (!component) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <p className="text-muted-foreground text-sm text-center">
          Select a component to configure
        </p>
      </div>
    );
  }

  const updateConfig = (key: string, value: any) => {
    onUpdate({
      component_config: {
        ...component.component_config,
        [key]: value,
      },
    });
  };

  const updateGridPosition = (key: string, value: number) => {
    onUpdate({
      grid_position: {
        ...component.grid_position,
        [key]: value,
      },
    });
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="text-lg font-semibold">Component Settings</h2>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Basic Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Basic Settings</h3>

          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={component.component_config.title || ""}
              onChange={(e) => {
                updateConfig("title", (e.target as any).value);
              }}
              placeholder="Component title"
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              value={component.component_config.description || ""}
              onChange={(e) => {
                updateConfig("description", (e.target as any).value);
              }}
              placeholder="Component description"
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label>Show Title</Label>
            <Switch
              checked={component.component_config.showTitle !== false}
              onCheckedChange={(checked) => updateConfig("showTitle", checked)}
            />
          </div>
        </div>

        {/* Layout Settings */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Layout</h3>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Column Span</Label>
              <span className="text-sm text-muted-foreground">
                {component.grid_position.col_span} / 12
              </span>
            </div>
            <Slider
              value={[component.grid_position.col_span]}
              onValueChange={([value]) => updateGridPosition("col_span", value)}
              min={1}
              max={12}
              step={1}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Row Span</Label>
              <span className="text-sm text-muted-foreground">
                {component.grid_position.row_span}
              </span>
            </div>
            <Slider
              value={[component.grid_position.row_span]}
              onValueChange={([value]) => updateGridPosition("row_span", value)}
              min={1}
              max={6}
              step={1}
              className="w-full"
            />
          </div>
        </div>

        {/* Chart-specific settings */}
        {component.component_type === "chart" && (
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Chart Settings</h3>

            <div className="space-y-2">
              <Label>Color Scheme</Label>
            <Input
              value={component.component_config.colorScheme || "default"}
              onChange={(e) => {
                updateConfig("colorScheme", (e.target as any).value);
              }}
              placeholder="default"
            />
            </div>
          </div>
        )}

        {/* Styling */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Styling</h3>

          <div className="space-y-2">
            <Label>Background Color</Label>
            <Input
              type="color"
              value={component.styling.backgroundColor || "#ffffff"}
              onChange={(e) => {
                onUpdate({
                  styling: {
                    ...component.styling,
                    backgroundColor: (e.target as any).value,
                  },
                });
              }}
              className="h-10"
            />
          </div>

          <div className="space-y-2">
            <Label>Border Color</Label>
            <Input
              type="color"
              value={component.styling.borderColor || "#e2e8f0"}
              onChange={(e) => {
                onUpdate({
                  styling: {
                    ...component.styling,
                    borderColor: (e.target as any).value,
                  },
                });
              }}
              className="h-10"
            />
          </div>

          <div className="space-y-2">
            <Label>Border Radius</Label>
            <div className="flex items-center gap-2">
              <Slider
                value={[parseInt(component.styling.borderRadius?.replace('px', '') || '8')]}
                onValueChange={([value]) => {
                  onUpdate({
                    styling: {
                      ...component.styling,
                      borderRadius: `${value}px`,
                    },
                  });
                }}
                min={0}
                max={32}
                step={1}
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground w-12 text-right">
                {component.styling.borderRadius || '8px'}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Padding</Label>
            <div className="flex items-center gap-2">
              <Slider
                value={[parseInt(component.styling.padding?.replace('px', '') || '16')]}
                onValueChange={([value]) => {
                  onUpdate({
                    styling: {
                      ...component.styling,
                      padding: `${value}px`,
                    },
                  });
                }}
                min={0}
                max={48}
                step={4}
                className="flex-1"
              />
              <span className="text-sm text-muted-foreground w-12 text-right">
                {component.styling.padding || '16px'}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label>Shadow</Label>
            <Switch
              checked={!!component.styling.shadow}
              onCheckedChange={(checked) => {
                onUpdate({
                  styling: {
                    ...component.styling,
                    shadow: checked ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : undefined,
                  },
                });
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
