import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useUpdateCustomWizard } from "./hooks";
import { toast } from "sonner";
import { ComponentSelector } from "./ComponentSelector";

interface EditWizardDialogProps {
  wizard: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditWizardDialog = ({ wizard, open, onOpenChange }: EditWizardDialogProps) => {
  const [formData, setFormData] = useState({
    name: wizard.name,
    description: wizard.description || "",
    wizard_type: wizard.wizard_type,
    practice_area: wizard.practice_area || "",
    technology: wizard.technology || "",
    form_schema: JSON.stringify(wizard.form_schema, null, 2),
    system_prompt: wizard.system_prompt || "",
    is_published: wizard.is_published,
  });

  const updateMutation = useUpdateCustomWizard();

  const handleSave = () => {
    try {
      const parsedSchema = JSON.parse(formData.form_schema);
      
      updateMutation.mutate({
        id: wizard.id,
        updates: {
          ...formData,
          form_schema: parsedSchema,
        }
      }, {
        onSuccess: () => {
          onOpenChange(false);
          toast.success("Wizard updated successfully");
        }
      });
    } catch (error) {
      toast.error("Invalid JSON in form schema");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Wizard: {wizard.name}</DialogTitle>
          <DialogDescription>
            Manually edit wizard configuration, form schema, and system prompt
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="schema">Form Schema</TabsTrigger>
            <TabsTrigger value="prompt">System Prompt</TabsTrigger>
            <TabsTrigger value="components">Components</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Wizard Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.currentTarget.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.currentTarget.value })}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Wizard Type</Label>
                <Select
                  value={formData.wizard_type}
                  onValueChange={(value) => setFormData({ ...formData, wizard_type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="practice">Practice Report</SelectItem>
                    <SelectItem value="technology">Technology Report</SelectItem>
                    <SelectItem value="vendor">Vendor Report</SelectItem>
                    <SelectItem value="comparison">Comparison Report</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="practice">Practice Area (optional)</Label>
                <Input
                  id="practice"
                  value={formData.practice_area}
                  onChange={(e) => setFormData({ ...formData, practice_area: e.currentTarget.value })}
                  placeholder="e.g., agile, devops"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="technology">Technology (optional)</Label>
              <Input
                id="technology"
                value={formData.technology}
                onChange={(e) => setFormData({ ...formData, technology: e.currentTarget.value })}
                placeholder="e.g., kubernetes, react"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="published"
                checked={formData.is_published}
                onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })}
              />
              <Label htmlFor="published">Published</Label>
            </div>
          </TabsContent>

          <TabsContent value="schema" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="schema">Form Schema (JSON)</Label>
              <Textarea
                id="schema"
                value={formData.form_schema}
                onChange={(e) => setFormData({ ...formData, form_schema: e.currentTarget.value })}
                rows={20}
                className="font-mono text-sm"
              />
              <p className="text-sm text-muted-foreground">
                Define fields and sections using JSON format. Each field should have: id, label, type, and optional validation rules.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="prompt" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="prompt">System Prompt</Label>
              <Textarea
                id="prompt"
                value={formData.system_prompt}
                onChange={(e) => setFormData({ ...formData, system_prompt: e.currentTarget.value })}
                rows={20}
                placeholder="Instructions for AI report generation based on wizard data..."
              />
            </div>
          </TabsContent>

          <TabsContent value="components" className="space-y-4">
            <ComponentSelector wizardId={wizard.id} />
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={updateMutation.isPending}>
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
