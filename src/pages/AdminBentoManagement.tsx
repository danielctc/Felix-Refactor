import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle2, XCircle, GripVertical, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useState, useEffect } from "react";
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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useBentoLayout, useUpdateBentoOrder, BentoComponent } from "@/features/bento-layout";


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

interface SortableBentoCardProps {
  component: BentoComponent;
}

const SortableBentoCard = ({ component }: SortableBentoCardProps) => {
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
    <Card
      ref={setNodeRef}
      style={style}
      className="hover:border-primary/50 transition-colors"
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing touch-none"
            >
              <GripVertical className="h-5 w-5 text-muted-foreground hover:text-foreground transition-colors" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="font-mono text-xs">
                  BENTO-{component.display_order.toString().padStart(2, '0')}
                </Badge>
                <Badge variant="outline" className={contentTypeColors[component.content_type]}>
                  {component.content_type}
                </Badge>
                {component.has_content ? (
                  <div className="flex items-center gap-1 text-sm text-green-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-xs">Active</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <XCircle className="h-4 w-4" />
                    <span className="text-xs">Empty</span>
                  </div>
                )}
              </div>
              <CardTitle className="text-xl">{component.label}</CardTitle>
              <CardDescription>{component.description}</CardDescription>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={component.route}>
                <ExternalLink className="h-4 w-4 mr-1" />
                View
              </Link>
            </Button>
            {component.edit_route && (
              <Button variant="default" size="sm" asChild>
                <Link to={component.edit_route}>
                  Edit Content
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          <span className="font-mono bg-muted/50 px-2 py-1 rounded">
            data-bento="{component.component_id}"
          </span>
          <span className="bg-muted/50 px-2 py-1 rounded">
            Order: {component.display_order}
          </span>
          <span className="bg-muted/50 px-2 py-1 rounded">
            Grid: {component.grid_span}
          </span>
        </div>
      </CardContent>
    </Card>
  );
};

const AdminBentoManagement = () => {
  const { data: bentoLayout, isLoading } = useBentoLayout();
  const updateOrder = useUpdateBentoOrder();
  const [components, setComponents] = useState<BentoComponent[]>([]);
  
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Update local state when data is fetched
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
        
        // Update order numbers
        const reorderedItems = newItems.map((item, index) => ({
          ...item,
          display_order: index + 1,
        }));
        
        // Save to database
        updateOrder.mutate(reorderedItems);
        
        return reorderedItems;
      });
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage
          title="Bento component management"
          description="Loading bento layout configuration..."
          breadcrumbs={[
            { label: "Admin", href: "/home" },
            { label: "Bento Management" },
          ]}
        >
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Bento component management"
        description="Overview of all bento layout components on the dashboard with content status and edit links. Drag components to reorder them."
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Bento Management" },
        ]}
      >
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dashboard Layout Overview</CardTitle>
              <CardDescription>
                The dashboard uses a bento-grid layout with 10 distinct components. Each component has a unique ID (data-bento attribute) for easy identification in dev tools. <strong>Drag and drop components to reorder them.</strong>
              </CardDescription>
            </CardHeader>
          </Card>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={components.map(c => c.component_id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid gap-4">
                {components.map((component) => (
                  <SortableBentoCard key={component.component_id} component={component} />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-lg">Development Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <strong className="text-foreground">Finding components in dev tools:</strong>
                <p className="text-muted-foreground mt-1">
                  Open browser DevTools and search for <code className="bg-muted px-1.5 py-0.5 rounded">data-bento</code> to locate any bento component quickly.
                </p>
              </div>
              <div>
                <strong className="text-foreground">Empty components:</strong>
                <p className="text-muted-foreground mt-1">
                  Components marked as "Empty" are placeholders ready for content. Use the edit links to populate them.
                </p>
              </div>
              <div>
                <strong className="text-foreground">Layout consistency:</strong>
                <p className="text-muted-foreground mt-1">
                  Gap spacing is controlled by the grid container: <code className="bg-muted px-1.5 py-0.5 rounded">gap-4 md:gap-6</code>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default AdminBentoManagement;
