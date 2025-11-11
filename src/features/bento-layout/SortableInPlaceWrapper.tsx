import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { GripVertical, Settings, Trash2, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { BentoComponent } from "./hooks";

interface SortableInPlaceWrapperProps {
  component: BentoComponent;
  children: ReactNode;
  onEdit: (component: BentoComponent) => void;
  onDelete: (component: BentoComponent) => void;
  onDuplicate: (component: BentoComponent) => void;
}

export function SortableInPlaceWrapper({
  component,
  children,
  onEdit,
  onDelete,
  onDuplicate,
}: SortableInPlaceWrapperProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: component.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative group",
        component.grid_span,
        isDragging && "z-50 opacity-50"
      )}
    >
      {/* Edit Mode Overlay */}
      <div className="absolute inset-0 bg-primary/5 border-2 border-primary/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="absolute top-2 left-2 text-xs font-mono bg-primary text-primary-foreground px-2 py-1 rounded">
          {component.grid_span}
        </div>
      </div>

      {/* Control Buttons */}
      <div className="absolute top-2 right-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onEdit(component)}
          className="shadow-lg"
          title="Edit component settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onDuplicate(component)}
          className="shadow-lg"
          title="Duplicate this component"
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => onDelete(component)}
          className="shadow-lg"
          title="Delete component"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="secondary"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing shadow-lg"
          title="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </Button>
      </div>

      {/* Actual Component Content */}
      {children}
    </div>
  );
}
