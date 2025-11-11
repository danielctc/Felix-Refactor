import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Save, LayoutGrid, GripVertical, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBentoLayout, useUpdateBentoOrder, BentoComponent } from "@/features/bento-layout";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface SortableBentoItemProps {
  component: BentoComponent;
}

const SortableBentoItem = ({ component }: SortableBentoItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: component.component_id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.7 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative rounded-2xl border-2 transition-all",
        "min-h-[160px] p-5",
        component.grid_span,
        isDragging ? "border-primary z-50 shadow-2xl bg-card" : "border-border/50 hover:border-primary/50 bg-card/50"
      )}
    >
      <div 
        {...attributes}
        {...listeners}
        className="absolute top-2 right-2 cursor-grab active:cursor-grabbing p-2 rounded-lg hover:bg-muted/50 transition-colors"
      >
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap pr-10">
          <Badge variant="outline" className="font-mono text-xs">
            #{component.display_order}
          </Badge>
          <Badge variant="secondary">
            {component.content_type}
          </Badge>
        </div>
        <h3 className="font-semibold text-lg">{component.label}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{component.description}</p>
        <div className="text-xs font-mono text-muted-foreground/70">
          {component.grid_span}
        </div>
      </div>
    </div>
  );
};

const AdminDashboardCustomizer = () => {
  const { data: bentoLayout, isLoading } = useBentoLayout();
  const updateOrder = useUpdateBentoOrder();
  const { toast } = useToast();
  const [components, setComponents] = useState<BentoComponent[]>([]);
  const [isDragMode, setIsDragMode] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (bentoLayout) {
      setComponents(bentoLayout);
    }
  }, [bentoLayout]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setComponents((items) => {
        const oldIndex = items.findIndex((item) => item.component_id === active.id);
        const newIndex = items.findIndex((item) => item.component_id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        const reorderedItems = newItems.map((item, index) => ({
          ...item,
          display_order: index + 1,
        }));
        
        return reorderedItems;
      });
    }
  };

  const handleSave = async () => {
    try {
      await updateOrder.mutateAsync(components);
      toast({
        title: "Layout saved",
        description: "Dashboard layout has been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Failed to save layout",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-muted-foreground">Loading dashboard customizer...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <CardTitle className="text-2xl flex items-center gap-2">
                  <LayoutGrid className="h-6 w-6" />
                  Dashboard Layout Customizer
                </CardTitle>
                <CardDescription>
                  Drag and drop to rearrange dashboard components. Changes affect the main dashboard at /home.
                </CardDescription>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="drag-mode"
                    checked={isDragMode}
                    onCheckedChange={setIsDragMode}
                  />
                  <Label htmlFor="drag-mode" className="cursor-pointer">
                    {isDragMode ? "Drag Mode" : "View Mode"}
                  </Label>
                </div>
                <Button onClick={handleSave} disabled={updateOrder.isPending}>
                  <Save className="h-4 w-4 mr-2" />
                  Save Layout
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/home">
                    <Eye className="h-4 w-4 mr-2" />
                    Preview
                  </Link>
                </Button>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Card className="p-6">
          <CardContent className="p-0">
            {isDragMode ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={components.map(c => c.component_id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid auto-rows-[minmax(160px,auto)] gap-4 md:gap-6 md:grid-cols-6 lg:grid-cols-12">
                    {components.map((component) => (
                      <SortableBentoItem key={component.component_id} component={component} />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            ) : (
              <div className="grid auto-rows-[minmax(160px,auto)] gap-4 md:gap-6 md:grid-cols-6 lg:grid-cols-12">
                {components.map((component) => (
                  <div
                    key={component.component_id}
                    className={cn(
                      "rounded-2xl border-2 border-border/50",
                      "min-h-[160px] p-5 bg-card/50",
                      component.grid_span
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="font-mono text-xs">
                          #{component.display_order}
                        </Badge>
                        <Badge variant="secondary">
                          {component.content_type}
                        </Badge>
                      </div>
                      <h3 className="font-semibold text-lg">{component.label}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">{component.description}</p>
                      <div className="text-xs font-mono text-muted-foreground/70">
                        {component.grid_span}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="pt-6">
            <div className="space-y-2 text-sm">
              <p><strong>Tip:</strong> Enable "Drag Mode" to rearrange components by dragging them.</p>
              <p><strong>Grid System:</strong> The layout uses a 12-column grid on large screens, 6 columns on medium, and full width on mobile.</p>
              <p><strong>Save:</strong> Click "Save Layout" to apply changes to the main dashboard.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboardCustomizer;
