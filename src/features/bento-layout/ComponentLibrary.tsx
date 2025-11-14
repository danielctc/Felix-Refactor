import { useDraggable } from "@dnd-kit/core";
import {
  BarChart3,
  FileText,
  Square,
  Table,
  Image as ImageIcon,
  TrendingUp,
  Minus,
  Layout,
  GripVertical,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { ComponentLibraryItem, ComponentType } from "./types";

const COMPONENT_LIBRARY: ComponentLibraryItem[] = [
  {
    type: "chart",
    label: "Chart",
    icon: "BarChart3",
    description: "Add visualization from existing reports",
    defaultConfig: { showTitle: true, chartType: "bar" },
    defaultGridPosition: { col_span: 6, row_span: 2, order: 0 },
  },
  {
    type: "text",
    label: "Text Block",
    icon: "FileText",
    description: "Rich text content",
    defaultConfig: { showTitle: false },
    defaultGridPosition: { col_span: 12, row_span: 1, order: 0 },
  },
  {
    type: "card",
    label: "Card",
    icon: "Square",
    description: "Content card with border",
    defaultConfig: { showTitle: true },
    defaultGridPosition: { col_span: 4, row_span: 1, order: 0 },
  },
  {
    type: "table",
    label: "Data Table",
    icon: "Table",
    description: "Tabular data display",
    defaultConfig: { showTitle: true },
    defaultGridPosition: { col_span: 12, row_span: 2, order: 0 },
  },
  {
    type: "image",
    label: "Image",
    icon: "ImageIcon",
    description: "Image or visualization",
    defaultConfig: {},
    defaultGridPosition: { col_span: 6, row_span: 2, order: 0 },
  },
  {
    type: "metric",
    label: "Metric",
    icon: "TrendingUp",
    description: "Single metric display",
    defaultConfig: { showTitle: true },
    defaultGridPosition: { col_span: 3, row_span: 1, order: 0 },
  },
  {
    type: "divider",
    label: "Divider",
    icon: "Minus",
    description: "Horizontal divider",
    defaultConfig: {},
    defaultGridPosition: { col_span: 12, row_span: 1, order: 0 },
  },
  {
    type: "container",
    label: "Container",
    icon: "Layout",
    description: "Group components together",
    defaultConfig: {},
    defaultGridPosition: { col_span: 12, row_span: 2, order: 0 },
  },
];

const iconMap: Record<string, any> = {
  BarChart3,
  FileText,
  Square,
  Table,
  ImageIcon,
  TrendingUp,
  Minus,
  Layout,
};

// Helper function to get icon name for component type
function getIconForType(type: string): string {
  const typeToIcon: Record<string, string> = {
    chart: "BarChart3",
    text: "FileText",
    card: "Square",
    table: "Table",
    image: "ImageIcon",
    metric: "TrendingUp",
    divider: "Minus",
    container: "Layout",
    "techfit-map": "BarChart3",
    "signal-curve": "TrendingUp",
    "capability-ladder": "BarChart3",
    "value-map": "BarChart3",
    "feature-priority-grid": "BarChart3",
    "signal-horizon": "BarChart3",
  };
  return typeToIcon[type] || "Square";
}

interface DraggableComponentProps {
  item: ComponentLibraryItem;
  onDoubleClick?: (item: ComponentLibraryItem) => void;
}

function DraggableComponent({ item, onDoubleClick }: DraggableComponentProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library-${item.type}`,
    data: item,
  });

  const Icon = iconMap[item.icon];

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onDoubleClick={() => onDoubleClick?.(item)}
      className={`group relative cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-50 scale-95" : ""
      } transition-all duration-200`}
    >
      <Card className="hover:border-primary hover:shadow-md transition-all">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-muted group-hover:bg-primary/10 transition-colors">
              <GripVertical className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <div className="p-2 rounded-lg bg-primary/10">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm mb-1">{item.label}</h3>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {item.description}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface ComponentLibraryProps {
  onComponentSelect?: (component: ComponentLibraryItem) => void;
  onComponentDoubleClick?: (component: ComponentLibraryItem) => void;
}

export function ComponentLibrary({ onComponentSelect, onComponentDoubleClick }: ComponentLibraryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch components from database
  const { data: dbComponents, isLoading } = useQuery({
    queryKey: ["component-library"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("component_library")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      
      // Map database components to ComponentLibraryItem format
      return data.map((comp): ComponentLibraryItem => ({
        type: comp.component_type as ComponentType,
        label: comp.name,
        icon: getIconForType(comp.component_type),
        description: comp.description || "",
        defaultConfig: (comp.schema as Record<string, any>) || {},
        defaultGridPosition: { col_span: 6, row_span: 2, order: 0 },
      }));
    },
  });

  // Combine hardcoded and database components
  const allComponents = [...COMPONENT_LIBRARY, ...(dbComponents || [])];
  
  const filteredComponents = allComponents.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="p-4 border-b bg-muted/30">
        <h2 className="text-lg font-semibold mb-1">Component Library</h2>
        <p className="text-xs text-muted-foreground mb-3">
          Drag components or double-click to add
        </p>
        <Input
          placeholder="Search components..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery((e.target as any).value);
          }}
          className="w-full"
        />
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="space-y-2">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {filteredComponents.map((item, index) => (
                <DraggableComponent 
                  key={`${item.type}-${index}`} 
                  item={item}
                  onDoubleClick={onComponentDoubleClick}
                />
              ))}
            </div>

            {filteredComponents.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>No components found</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
