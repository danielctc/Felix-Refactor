import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useUpdateCustomWizard } from "./hooks";
import { IconPicker } from "./IconPicker";
import { TagsInput } from "./TagsInput";

interface EditWizardDialogProps {
  wizard: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditWizardDialog({ wizard, open, onOpenChange }: EditWizardDialogProps) {
  const [name, setName] = useState(wizard?.name || "");
  const [description, setDescription] = useState(wizard?.description || "");
  const [wizardType, setWizardType] = useState(wizard?.wizard_type || "practice");
  const [technology, setTechnology] = useState(wizard?.technology || "");
  const [practiceArea, setPracticeArea] = useState(wizard?.practice_area || "");
  const [systemPrompt, setSystemPrompt] = useState(wizard?.system_prompt || "");
  const [formSchema, setFormSchema] = useState(JSON.stringify(wizard?.form_schema || {}, null, 2));
  const [isFeatured, setIsFeatured] = useState(wizard?.is_featured || false);
  const [featuredOrder, setFeaturedOrder] = useState(wizard?.featured_order || 0);
  const [iconName, setIconName] = useState(wizard?.icon_name || "Wand2");
  const [tags, setTags] = useState<string[]>(wizard?.tags || []);
  const updateMutation = useUpdateCustomWizard();

  useEffect(() => {
    if (wizard) {
      setName(wizard.name || "");
      setDescription(wizard.description || "");
      setWizardType(wizard.wizard_type || "practice");
      setTechnology(wizard.technology || "");
      setPracticeArea(wizard.practice_area || "");
      setSystemPrompt(wizard.system_prompt || "");
      setFormSchema(JSON.stringify(wizard.form_schema || {}, null, 2));
      setIsFeatured(wizard.is_featured || false);
      setFeaturedOrder(wizard.featured_order || 0);
      setIconName(wizard.icon_name || "Wand2");
      setTags(wizard.tags || []);
    }
  }, [wizard]);

  const handleSave = async () => {
    let parsedSchema;
    try {
      parsedSchema = JSON.parse(formSchema);
    } catch (e) {
      toast.error("Invalid JSON in form schema");
      return;
    }

    updateMutation.mutate({
      id: wizard.id,
      updates: {
        name,
        description,
        wizard_type: wizardType,
        technology: technology || null,
        practice_area: practiceArea || null,
        system_prompt: systemPrompt,
        form_schema: parsedSchema,
        is_featured: isFeatured,
        featured_order: isFeatured ? featuredOrder : null,
        icon_name: iconName,
        tags,
      },
    }, {
      onSuccess: () => {
        onOpenChange(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Wizard</DialogTitle>
          <DialogDescription>Update wizard configuration and form schema</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="edit-name">Wizard Name</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e: any) => setName(e.currentTarget.value)}
            />
          </div>

          <div>
            <Label htmlFor="edit-description">Description</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e: any) => setDescription(e.currentTarget.value)}
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="edit-type">Wizard Type</Label>
            <Select value={wizardType} onValueChange={setWizardType}>
              <SelectTrigger id="edit-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="practice">Practice Report</SelectItem>
                <SelectItem value="technology">Technology Evaluation</SelectItem>
                <SelectItem value="vendor">Vendor Assessment</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {wizardType === "technology" && (
            <div>
              <Label htmlFor="edit-technology">Technology Name</Label>
              <Input
                id="edit-technology"
                value={technology}
                onChange={(e: any) => setTechnology(e.currentTarget.value)}
              />
            </div>
          )}

          {wizardType === "practice" && (
            <div>
              <Label htmlFor="edit-practice">Practice Area</Label>
              <Input
                id="edit-practice"
                value={practiceArea}
                onChange={(e: any) => setPracticeArea(e.currentTarget.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="edit-system-prompt">System Prompt</Label>
            <Textarea
              id="edit-system-prompt"
              value={systemPrompt}
              onChange={(e: any) => setSystemPrompt(e.currentTarget.value)}
              rows={4}
              className="font-mono text-sm"
            />
          </div>

          <div>
            <Label htmlFor="edit-schema">Form Schema (JSON)</Label>
            <Textarea
              id="edit-schema"
              value={formSchema}
              onChange={(e: any) => setFormSchema(e.currentTarget.value)}
              rows={12}
              className="font-mono text-sm"
            />
          </div>

          <Separator className="my-4" />

          <div className="space-y-4 pt-2">
            <h4 className="font-medium text-sm">Featured & Discovery</h4>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="is-featured"
                checked={isFeatured}
                onCheckedChange={(checked) => setIsFeatured(checked as boolean)}
              />
              <Label htmlFor="is-featured" className="font-normal cursor-pointer">
                Mark as featured wizard
              </Label>
            </div>

            {isFeatured && (
              <div>
                <Label htmlFor="featured-order">Featured Display Order</Label>
                <Input
                  id="featured-order"
                  type="number"
                  value={featuredOrder}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const value = (e.currentTarget as any).value;
                    setFeaturedOrder(parseInt(value) || 0);
                  }}
                  placeholder="0"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Lower numbers appear first (0 = highest priority)
                </p>
              </div>
            )}

            <IconPicker value={iconName} onChange={setIconName} />

            <TagsInput
              value={tags}
              onChange={setTags}
              suggestions={["popular", "recommended", "agile", "cloud", "security", "devops"]}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
