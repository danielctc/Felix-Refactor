import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";

interface ComponentSelectorProps {
  wizardId: string;
}

export const ComponentSelector = ({ wizardId }: ComponentSelectorProps) => {
  const queryClient = useQueryClient();
  const [selectedComponent, setSelectedComponent] = useState<any>(null);
  const [fieldMapping, setFieldMapping] = useState("{}");
  const [renderCondition, setRenderCondition] = useState("{}");

  // Fetch all components
  const { data: components } = useQuery({
    queryKey: ["componentLibrary"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("component_library")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch wizard's current components
  const { data: wizardComponents } = useQuery({
    queryKey: ["wizardComponents", wizardId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wizard_components")
        .select("*, component:component_library(*)")
        .eq("wizard_id", wizardId)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const addComponentMutation = useMutation({
    mutationFn: async (componentId: string) => {
      const { data, error } = await supabase
        .from("wizard_components")
        .insert({
          wizard_id: wizardId,
          component_id: componentId,
          field_mapping: JSON.parse(fieldMapping || "{}"),
          render_condition: JSON.parse(renderCondition || "{}"),
          display_order: (wizardComponents?.length || 0) + 1,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wizardComponents", wizardId] });
      setSelectedComponent(null);
      setFieldMapping("{}");
      setRenderCondition("{}");
      toast.success("Component added to wizard");
    },
  });

  const removeComponentMutation = useMutation({
    mutationFn: async (mappingId: string) => {
      const { error } = await supabase
        .from("wizard_components")
        .delete()
        .eq("id", mappingId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wizardComponents", wizardId] });
      toast.success("Component removed from wizard");
    },
  });

  const handleAddComponent = () => {
    if (!selectedComponent) {
      toast.error("Please select a component");
      return;
    }

    try {
      JSON.parse(fieldMapping);
      JSON.parse(renderCondition);
      addComponentMutation.mutate(selectedComponent.id);
    } catch (error) {
      toast.error("Invalid JSON in mapping or condition");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium mb-4">Available Components</h3>
        <div className="grid grid-cols-2 gap-4">
          {components?.map((component) => (
            <Card
              key={component.id}
              className={`p-4 cursor-pointer transition-colors ${
                selectedComponent?.id === component.id ? "border-primary" : ""
              }`}
              onClick={() => setSelectedComponent(component)}
            >
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <h4 className="font-medium">{component.name}</h4>
                  <p className="text-sm text-muted-foreground">{component.description}</p>
                  <Badge variant="secondary">{component.component_type}</Badge>
                </div>
                <Checkbox checked={selectedComponent?.id === component.id} />
              </div>
            </Card>
          ))}
        </div>
      </div>

      {selectedComponent && (
        <div className="space-y-4 p-4 border rounded-lg">
          <h4 className="font-medium">Configure: {selectedComponent.name}</h4>
          
          <div className="space-y-2">
            <Label>Field Mapping (JSON)</Label>
            <Textarea
              value={fieldMapping}
              onChange={(e) => setFieldMapping(e.currentTarget.value)}
              rows={4}
              className="font-mono text-sm"
              placeholder='{"componentProp": "wizardField"}'
            />
            <p className="text-xs text-muted-foreground">
              Map wizard form fields to component properties
            </p>
          </div>

          <div className="space-y-2">
            <Label>Render Condition (JSON)</Label>
            <Textarea
              value={renderCondition}
              onChange={(e) => setRenderCondition(e.currentTarget.value)}
              rows={4}
              className="font-mono text-sm"
              placeholder='{"field": "includeGantt", "operator": "equals", "value": true}'
            />
            <p className="text-xs text-muted-foreground">
              Conditionally show this component based on wizard data
            </p>
          </div>

          <Button onClick={handleAddComponent} disabled={addComponentMutation.isPending}>
            <Plus className="w-4 h-4 mr-2" />
            Add Component
          </Button>
        </div>
      )}

      <div>
        <h3 className="text-lg font-medium mb-4">Wizard Components</h3>
        {wizardComponents && wizardComponents.length > 0 ? (
          <div className="space-y-2">
            {wizardComponents.map((mapping: any) => (
              <Card key={mapping.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{mapping.component.name}</h4>
                    <p className="text-sm text-muted-foreground">{mapping.component.description}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeComponentMutation.mutate(mapping.id)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No components added yet</p>
        )}
      </div>
    </div>
  );
};
