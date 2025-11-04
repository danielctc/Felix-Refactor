import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  BarChart3, 
  MessageSquare, 
  TrendingUp, 
  Users, 
  FileText,
  Sparkles,
  Plus,
  Type,
  Heading1,
  AlignLeft,
  Image,
  List,
  ListOrdered,
  Circle,
  Code,
  Rows,
  MinusSquare,
  CheckSquare,
  ToggleLeft,
  Sliders,
  MousePointer,
  GitBranch,
  BarChart,
  LineChart,
  PieChart,
  AreaChart,
  Radar,
  Activity
} from "lucide-react";

type ElementType = 
  // Content
  | "text" | "heading" | "paragraph" | "markdown"
  // Charts
  | "bar-chart" | "line-chart" | "pie-chart" | "area-chart" | "radar-chart" | "mini-chart" | "radial-chart"
  // Layout
  | "grid" | "divider"
  // Display
  | "image" | "list-block" | "steps" | "carousel" | "code-block"
  // Forms
  | "input" | "textarea" | "select" | "radio-group" | "checkbox" | "switch" | "slider"
  // Triggers
  | "button" | "followup-block" | "switch-group" | "toggle-group"
  // Legacy C1
  | "summary" | "sentiment" | "skills-radar" | "partners" | "cost-breakdown" | "metric";

interface C1Element {
  id: string;
  type: ElementType;
  icon: any;
  label: string;
  description: string;
  category: "content" | "charts" | "layout" | "display" | "forms" | "triggers" | "legacy";
}

const C1_ELEMENTS: C1Element[] = [
  // Content Elements
  {
    id: "text",
    type: "text",
    icon: Type,
    label: "Text",
    description: "Basic text content",
    category: "content"
  },
  {
    id: "heading",
    type: "heading",
    icon: Heading1,
    label: "Heading",
    description: "Section heading",
    category: "content"
  },
  {
    id: "paragraph",
    type: "paragraph",
    icon: AlignLeft,
    label: "Paragraph",
    description: "Text paragraph",
    category: "content"
  },
  {
    id: "markdown",
    type: "markdown",
    icon: FileText,
    label: "Markdown",
    description: "Formatted markdown content",
    category: "content"
  },
  
  // Charts
  {
    id: "bar-chart",
    type: "bar-chart",
    icon: BarChart,
    label: "Bar Chart",
    description: "Vertical or horizontal bar chart",
    category: "charts"
  },
  {
    id: "line-chart",
    type: "line-chart",
    icon: LineChart,
    label: "Line Chart",
    description: "Line graph for trends",
    category: "charts"
  },
  {
    id: "pie-chart",
    type: "pie-chart",
    icon: PieChart,
    label: "Pie Chart",
    description: "Circular proportion chart",
    category: "charts"
  },
  {
    id: "area-chart",
    type: "area-chart",
    icon: AreaChart,
    label: "Area Chart",
    description: "Filled area graph",
    category: "charts"
  },
  {
    id: "radar-chart",
    type: "radar-chart",
    icon: Radar,
    label: "Radar Chart",
    description: "Multi-dimensional comparison",
    category: "charts"
  },
  {
    id: "mini-chart",
    type: "mini-chart",
    icon: Activity,
    label: "Mini Chart",
    description: "Compact sparkline chart",
    category: "charts"
  },
  {
    id: "radial-chart",
    type: "radial-chart",
    icon: Circle,
    label: "Radial Chart",
    description: "Circular progress chart",
    category: "charts"
  },
  
  // Layout
  {
    id: "grid",
    type: "grid",
    icon: Rows,
    label: "Grid",
    description: "Multi-column layout",
    category: "layout"
  },
  {
    id: "divider",
    type: "divider",
    icon: MinusSquare,
    label: "Divider",
    description: "Visual separator",
    category: "layout"
  },
  
  // Display
  {
    id: "image",
    type: "image",
    icon: Image,
    label: "Image",
    description: "Display images",
    category: "display"
  },
  {
    id: "list-block",
    type: "list-block",
    icon: List,
    label: "List Block",
    description: "Bullet or numbered list",
    category: "display"
  },
  {
    id: "steps",
    type: "steps",
    icon: ListOrdered,
    label: "Steps",
    description: "Step-by-step instructions",
    category: "display"
  },
  {
    id: "code-block",
    type: "code-block",
    icon: Code,
    label: "Code Block",
    description: "Syntax-highlighted code",
    category: "display"
  },
  
  // Forms
  {
    id: "input",
    type: "input",
    icon: Type,
    label: "Input",
    description: "Text input field",
    category: "forms"
  },
  {
    id: "textarea",
    type: "textarea",
    icon: AlignLeft,
    label: "Text Area",
    description: "Multi-line text input",
    category: "forms"
  },
  {
    id: "select",
    type: "select",
    icon: List,
    label: "Select",
    description: "Dropdown selection",
    category: "forms"
  },
  {
    id: "radio-group",
    type: "radio-group",
    icon: Circle,
    label: "Radio Group",
    description: "Single choice selection",
    category: "forms"
  },
  {
    id: "checkbox",
    type: "checkbox",
    icon: CheckSquare,
    label: "Checkbox",
    description: "Boolean toggle",
    category: "forms"
  },
  {
    id: "switch",
    type: "switch",
    icon: ToggleLeft,
    label: "Switch",
    description: "On/off toggle",
    category: "forms"
  },
  {
    id: "slider",
    type: "slider",
    icon: Sliders,
    label: "Slider",
    description: "Range input slider",
    category: "forms"
  },
  
  // Triggers
  {
    id: "button",
    type: "button",
    icon: MousePointer,
    label: "Button",
    description: "Action button",
    category: "triggers"
  },
  {
    id: "followup-block",
    type: "followup-block",
    icon: GitBranch,
    label: "Followup Block",
    description: "Interactive followup actions",
    category: "triggers"
  },
  
  // Legacy C1 Elements
  {
    id: "summary",
    type: "summary",
    icon: FileText,
    label: "Report Summary",
    description: "High-level overview and key findings",
    category: "legacy"
  },
  {
    id: "sentiment",
    type: "sentiment",
    icon: MessageSquare,
    label: "Sentiment Analysis",
    description: "Quotes and sentiment scores",
    category: "legacy"
  },
  {
    id: "skills-radar",
    type: "skills-radar",
    icon: TrendingUp,
    label: "Skills Radar",
    description: "Multi-dimensional capability assessment",
    category: "legacy"
  },
  {
    id: "partners",
    type: "partners",
    icon: Users,
    label: "Partners List",
    description: "Recommended partners and vendors",
    category: "legacy"
  },
  {
    id: "cost-breakdown",
    type: "cost-breakdown",
    icon: BarChart3,
    label: "Cost Breakdown",
    description: "Detailed cost analysis and breakdown",
    category: "legacy"
  },
  {
    id: "metric",
    type: "metric",
    icon: Sparkles,
    label: "Custom Metric",
    description: "Display a custom metric or KPI",
    category: "legacy"
  }
];

interface CanvasElement extends C1Element {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function DesignerTab() {
  const [canvasElements, setCanvasElements] = useState<CanvasElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);

  const addElement = (element: C1Element) => {
    const newElement: CanvasElement = {
      ...element,
      id: `${element.type}-${Date.now()}`,
      x: 20,
      y: 20 + canvasElements.length * 120,
      width: 400,
      height: 200,
    };
    setCanvasElements([...canvasElements, newElement]);
  };

  const removeElement = (id: string) => {
    setCanvasElements(canvasElements.filter(el => el.id !== id));
    if (selectedElement === id) {
      setSelectedElement(null);
    }
  };

  const updateElement = (id: string, updates: Partial<CanvasElement>) => {
    setCanvasElements(canvasElements.map(el => 
      el.id === id ? { ...el, ...updates } : el
    ));
  };

  const selected = canvasElements.find(el => el.id === selectedElement);

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      {/* C1 Elements Palette */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Thesys Elements</CardTitle>
          <CardDescription>
            All available report components
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 max-h-[700px] overflow-y-auto">
          {["content", "charts", "layout", "display", "forms", "triggers", "legacy"].map((category) => {
            const categoryElements = C1_ELEMENTS.filter(el => el.category === category);
            if (categoryElements.length === 0) return null;
            
            return (
              <div key={category}>
                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                  {category}
                </h4>
                <div className="space-y-2">
                  {categoryElements.map((element) => {
                    const Icon = element.icon;
                    return (
                      <Button
                        key={element.id}
                        variant="outline"
                        className="w-full justify-start h-auto py-2"
                        onClick={() => addElement(element)}
                      >
                        <Icon className="mr-2 h-4 w-4 shrink-0" />
                        <div className="text-left flex-1 min-w-0">
                          <div className="font-medium text-sm">{element.label}</div>
                          <div className="text-xs text-muted-foreground truncate">{element.description}</div>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Canvas */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Report Canvas</CardTitle>
          <CardDescription>
            Visual layout of your report components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border-2 border-dashed border-muted rounded-lg min-h-[600px] bg-muted/5 relative">
            {canvasElements.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                <div className="text-center space-y-2">
                  <Sparkles className="h-12 w-12 mx-auto opacity-50" />
                  <p>Add Thesys elements from the palette</p>
                </div>
              </div>
            ) : (
              canvasElements.map((element) => {
                const Icon = element.icon;
                return (
                  <div
                    key={element.id}
                    className={`absolute border-2 rounded-lg p-4 bg-card cursor-pointer transition-all ${
                      selectedElement === element.id 
                        ? "border-primary shadow-lg" 
                        : "border-border hover:border-primary/50"
                    }`}
                    style={{
                      left: element.x,
                      top: element.y,
                      width: element.width,
                      height: element.height,
                    }}
                    onClick={() => setSelectedElement(element.id)}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="h-4 w-4" />
                      <span className="font-medium text-sm">{element.label}</span>
                      <Badge variant="secondary" className="ml-auto text-xs">
                        {element.type}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {element.description}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Properties Panel */}
      <Card className="lg:col-span-1">
        <CardHeader>
          <CardTitle>Properties</CardTitle>
          <CardDescription>
            Configure selected element
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selected ? (
            <div className="space-y-4">
              <div>
                <Label className="text-xs">Element Type</Label>
                <p className="text-sm font-medium">{selected.label}</p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="element-x">X Position</Label>
                <Input
                  id="element-x"
                  type="number"
                  value={selected.x}
                  onChange={(e) => updateElement(selected.id, { x: parseInt(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="element-y">Y Position</Label>
                <Input
                  id="element-y"
                  type="number"
                  value={selected.y}
                  onChange={(e) => updateElement(selected.id, { y: parseInt(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="element-width">Width</Label>
                <Input
                  id="element-width"
                  type="number"
                  value={selected.width}
                  onChange={(e) => updateElement(selected.id, { width: parseInt(e.target.value) })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="element-height">Height</Label>
                <Input
                  id="element-height"
                  type="number"
                  value={selected.height}
                  onChange={(e) => updateElement(selected.id, { height: parseInt(e.target.value) })}
                />
              </div>

              <Button
                variant="destructive"
                size="sm"
                className="w-full"
                onClick={() => removeElement(selected.id)}
              >
                Remove Element
              </Button>
            </div>
          ) : (
            <div className="text-sm text-muted-foreground text-center py-8">
              Select an element on the canvas to edit its properties
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
