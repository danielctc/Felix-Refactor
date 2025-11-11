import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { BentoComponent } from "./hooks";
import { useState } from "react";

interface ComponentSettingsDialogProps {
  component: BentoComponent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (component: BentoComponent) => void;
}

export function ComponentSettingsDialog({
  component,
  open,
  onOpenChange,
  onSave,
}: ComponentSettingsDialogProps) {
  const [editedComponent, setEditedComponent] = useState<BentoComponent | null>(component);

  if (!component || !editedComponent) return null;

  const handleSave = () => {
    onSave(editedComponent);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {component.label}</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Label</Label>
            <Input
              value={editedComponent.label}
              onChange={(e) => setEditedComponent({ ...editedComponent, label: e.currentTarget.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Grid Span</Label>
            <Select
              value={editedComponent.grid_span}
              onValueChange={(value) => setEditedComponent({ ...editedComponent, grid_span: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="col-span-full md:col-span-3">1/4 Width (3 cols)</SelectItem>
                <SelectItem value="col-span-full md:col-span-4">1/3 Width (4 cols)</SelectItem>
                <SelectItem value="col-span-full md:col-span-6">Half Width (6 cols)</SelectItem>
                <SelectItem value="col-span-full md:col-span-8">2/3 Width (8 cols)</SelectItem>
                <SelectItem value="col-span-full md:col-span-12">Full Width (12 cols)</SelectItem>
                <SelectItem value="col-span-full md:col-span-6 lg:col-span-5">Responsive 5</SelectItem>
                <SelectItem value="col-span-full md:col-span-6 lg:col-span-7">Responsive 7</SelectItem>
                <SelectItem value="col-span-full md:col-span-6 lg:col-span-5 lg:row-span-2">Double Height 5</SelectItem>
                <SelectItem value="col-span-full md:col-span-6 lg:col-span-7 lg:row-span-2">Double Height 7</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Content Type</Label>
            <Input
              value={editedComponent.content_type}
              onChange={(e) => setEditedComponent({ ...editedComponent, content_type: (e.target as HTMLInputElement).value })}
              placeholder="hero, media, stats, etc."
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              value={editedComponent.description || ""}
              onChange={(e) => setEditedComponent({ ...editedComponent, description: (e.target as HTMLInputElement).value })}
              placeholder="Optional description"
            />
          </div>

          <div className="space-y-2">
            <Label>Image URL</Label>
            <Input
              value={editedComponent.image_url || ""}
              onChange={(e) => setEditedComponent({ ...editedComponent, image_url: (e.target as HTMLInputElement).value })}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-2">
            <Label>Image Alt Text</Label>
            <Input
              value={editedComponent.image_alt || ""}
              onChange={(e) => setEditedComponent({ ...editedComponent, image_alt: (e.target as HTMLInputElement).value })}
              placeholder="Descriptive alt text"
            />
          </div>

          <div className="space-y-2">
            <Label>Video URL</Label>
            <Input
              value={editedComponent.video_url || ""}
              onChange={(e) => setEditedComponent({ ...editedComponent, video_url: (e.target as HTMLInputElement).value })}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-2">
            <Label>Route</Label>
            <Input
              value={editedComponent.route}
              onChange={(e) => setEditedComponent({ ...editedComponent, route: (e.target as HTMLInputElement).value })}
              placeholder="/page-route"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_active"
              checked={editedComponent.is_active}
              onCheckedChange={(checked) => 
                setEditedComponent({ ...editedComponent, is_active: checked as boolean })
              }
            />
            <Label htmlFor="is_active">Active</Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="has_content"
              checked={editedComponent.has_content}
              onCheckedChange={(checked) => 
                setEditedComponent({ ...editedComponent, has_content: checked as boolean })
              }
            />
            <Label htmlFor="has_content">Has Content</Label>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}