import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";
import { COMPONENT_REGISTRY } from "./componentRegistry";

interface ComponentSelectorProps {
  components: Array<{
    component_id: string;
    field_mapping: Record<string, any>;
    render_condition?: string;
    display_order: number;
  }>;
  onChange: (components: any[]) => void;
}

export function ComponentSelector({ components, onChange }: ComponentSelectorProps) {
  const [selectedComponents, setSelectedComponents] = useState(components || []);

  const addComponent = () => {
    const newComponent = {
      component_id: "cost-breakdown-card",
      field_mapping: {},
      render_condition: "",
      display_order: selectedComponents.length,
    };
    const updated = [...selectedComponents, newComponent];
    setSelectedComponents(updated);
    onChange(updated);
  };

  const removeComponent = (index: number) => {
    const updated = selectedComponents.filter((_, i) => i !== index);
    setSelectedComponents(updated);
    onChange(updated);
  };

  const updateComponent = (index: number, field: string, value: any) => {
    const updated = [...selectedComponents];
    updated[index] = { ...updated[index], [field]: value };
    setSelectedComponents(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Report Components</Label>
        <Button type="button" size="sm" onClick={addComponent}>
          <Plus className="w-4 h-4 mr-2" />
          Add Component
        </Button>
      </div>

      {selectedComponents.map((comp, index) => (
        <Card key={index} className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Label>Component {index + 1}</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeComponent(index)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>

          <div>
            <Label>Component Type</Label>
            <Select
              value={comp.component_id}
              onValueChange={(value) => updateComponent(index, "component_id", value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(COMPONENT_REGISTRY).map((key) => (
                  <SelectItem key={key} value={key}>
                    {key.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Field Mapping (JSON)</Label>
            <Textarea
              value={JSON.stringify(comp.field_mapping, null, 2)}
              onChange={(e: any) => {
                try {
                  const parsed = JSON.parse(e.currentTarget.value);
                  updateComponent(index, "field_mapping", parsed);
                } catch (e) {
                  // Invalid JSON, don't update
                }
              }}
              rows={4}
              className="font-mono text-sm"
            />
          </div>

          <div>
            <Label>Render Condition (Optional)</Label>
            <Input
              value={comp.render_condition || ""}
              onChange={(e: any) => updateComponent(index, "render_condition", e.currentTarget.value)}
              placeholder="e.g., show-timeline === true"
            />
          </div>

          <div>
            <Label>Display Order</Label>
            <Input
              type="number"
              value={comp.display_order}
              onChange={(e: any) => updateComponent(index, "display_order", parseInt(e.currentTarget.value))}
            />
          </div>
        </Card>
      ))}

      {selectedComponents.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No components added yet. Click "Add Component" to get started.
        </p>
      )}
    </div>
  );
}
