import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GripVertical, Trash2, Copy, Settings } from "lucide-react";
import type { ReportBentoComponent } from "./types";

interface SortableComponentProps {
  component: ReportBentoComponent;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onConfigure: (id: string) => void;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function SortableComponent({
  component,
  onDelete,
  onDuplicate,
  onConfigure,
  isSelected,
  onSelect,
}: SortableComponentProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: component.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const colSpan = component.grid_position.col_span;
  const gridClass = `col-span-${Math.min(colSpan, 12)}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`${gridClass} ${isSelected ? "ring-2 ring-primary" : ""}`}
      onClick={() => onSelect(component.id)}
    >
      <Card className="p-4 cursor-pointer hover:border-primary transition-colors">
        <div className="flex items-center gap-2 mb-2">
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded"
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </button>
          <span className="text-sm font-medium flex-1">
            {component.component_type}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              onConfigure(component.id);
            }}
          >
            <Settings className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(component.id);
            }}
          >
            <Copy className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(component.id);
            }}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
        <div className="min-h-[80px] bg-muted/30 rounded flex items-center justify-center">
          <span className="text-xs text-muted-foreground">
            {component.component_config.title || "Configure component"}
          </span>
        </div>
      </Card>
    </div>
  );
}

interface DesignCanvasProps {
  components: ReportBentoComponent[];
  onComponentsChange: (components: ReportBentoComponent[]) => void;
  selectedComponentId: string | null;
  onSelectComponent: (id: string | null) => void;
}

export function DesignCanvas({
  components,
  onComponentsChange,
  selectedComponentId,
  onSelectComponent,
}: DesignCanvasProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: "design-canvas",
  });

  const handleDelete = (id: string) => {
    onComponentsChange(components.filter((c) => c.id !== id));
    if (selectedComponentId === id) {
      onSelectComponent(null);
    }
  };

  const handleDuplicate = (id: string) => {
    const component = components.find((c) => c.id === id);
    if (component) {
      const newComponent: ReportBentoComponent = {
        ...component,
        id: crypto.randomUUID(),
        grid_position: {
          ...component.grid_position,
          order: components.length,
        },
      };
      onComponentsChange([...components, newComponent]);
    }
  };

  const handleConfigure = (id: string) => {
    onSelectComponent(id);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold">Design Canvas</h2>
        <p className="text-sm text-muted-foreground">
          Drag components from the library to build your layout
        </p>
      </div>

      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-6 ${
          isOver ? "bg-primary/5" : ""
        }`}
      >
        {components.length === 0 ? (
          <div className="h-full flex items-center justify-center border-2 border-dashed border-muted-foreground/25 rounded-lg">
            <div className="text-center">
              <p className="text-muted-foreground mb-2">
                Your canvas is empty
              </p>
              <p className="text-sm text-muted-foreground">
                Drag components from the library to get started
              </p>
            </div>
          </div>
        ) : (
          <SortableContext
            items={components.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="grid grid-cols-12 gap-4">
              {components.map((component) => (
                <SortableComponent
                  key={component.id}
                  component={component}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                  onConfigure={handleConfigure}
                  isSelected={selectedComponentId === component.id}
                  onSelect={onSelectComponent}
                />
              ))}
            </div>
          </SortableContext>
        )}
      </div>
    </div>
  );
}
