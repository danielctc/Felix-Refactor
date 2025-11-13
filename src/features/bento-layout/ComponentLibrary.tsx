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
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useState, ChangeEvent } from "react";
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

interface DraggableComponentProps {
  item: ComponentLibraryItem;
}

function DraggableComponent({ item }: DraggableComponentProps) {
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
      className={`cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <Card className="hover:border-primary transition-colors">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-muted">
              <Icon className="h-5 w-5 text-foreground" />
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
}

export function ComponentLibrary({ onComponentSelect }: ComponentLibraryProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredComponents = COMPONENT_LIBRARY.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-3">Component Library</h2>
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
        <div className="space-y-2">
          {filteredComponents.map((item) => (
            <DraggableComponent key={item.type} item={item} />
          ))}
        </div>

        {filteredComponents.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <p>No components found</p>
          </div>
        )}
      </div>
    </div>
  );
}
