import { Link } from "react-router-dom";
import { CheckCircle2, XCircle, Edit, ExternalLink } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BentoComponent } from "./hooks";

const contentTypeColors: Record<BentoComponent['content_type'], string> = {
  hero: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  image: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  cards: 'bg-green-500/10 text-green-400 border-green-500/20',
  analytics: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  ad: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  reports: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  templates: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  links: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
};

interface SortableBentoGridItemProps {
  component: BentoComponent;
}

const SortableBentoGridItem = ({ component }: SortableBentoGridItemProps) => {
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
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative rounded-lg border-2 border-border/50 transition-all hover:border-primary/50",
        "bg-card/30 backdrop-blur-sm",
        "min-h-[120px] p-4 cursor-move",
        component.grid_span,
        isDragging && "z-50 shadow-lg"
      )}
      {...attributes}
      {...listeners}
    >
      <div className="flex flex-col h-full gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="font-mono text-xs">
                #{component.display_order}
              </Badge>
              <Badge variant="outline" className={contentTypeColors[component.content_type]}>
                {component.content_type}
              </Badge>
              {component.has_content ? (
                <CheckCircle2 className="h-3 w-3 text-green-400" />
              ) : (
                <XCircle className="h-3 w-3 text-muted-foreground" />
              )}
            </div>
            <h3 className="font-semibold text-sm line-clamp-1">{component.label}</h3>
            <p className="text-xs text-muted-foreground line-clamp-2">{component.description}</p>
          </div>
        </div>

        <div className="mt-auto flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            asChild
            onClick={(e) => e.stopPropagation()}
            className="h-7 text-xs"
          >
            <Link to={component.route}>
              <ExternalLink className="h-3 w-3 mr-1" />
              View
            </Link>
          </Button>
          {component.edit_route && (
            <Button 
              variant="default" 
              size="sm" 
              asChild
              onClick={(e) => e.stopPropagation()}
              className="h-7 text-xs"
            >
              <Link to={component.edit_route}>
                <Edit className="h-3 w-3 mr-1" />
                Edit
              </Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

interface BentoGridPreviewProps {
  components: BentoComponent[];
  onReorder: (components: BentoComponent[]) => void;
}

export const BentoGridPreview = ({ components, onReorder }: BentoGridPreviewProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = components.findIndex((item) => item.component_id === active.id);
      const newIndex = components.findIndex((item) => item.component_id === over.id);
      
      const newItems = arrayMove(components, oldIndex, newIndex);
      
      const reorderedItems = newItems.map((item, index) => ({
        ...item,
        display_order: index + 1,
      }));
      
      onReorder(reorderedItems);
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={components.map(c => c.component_id)}
        strategy={rectSortingStrategy}
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 w-full">
          {components.map((component) => (
            <SortableBentoGridItem key={component.component_id} component={component} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
