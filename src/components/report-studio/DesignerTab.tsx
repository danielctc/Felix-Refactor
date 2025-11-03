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
  Plus
} from "lucide-react";

interface C1Element {
  id: string;
  type: "summary" | "sentiment" | "skills-radar" | "partners" | "cost-breakdown" | "metric";
  icon: any;
  label: string;
  description: string;
}

const C1_ELEMENTS: C1Element[] = [
  {
    id: "summary",
    type: "summary",
    icon: FileText,
    label: "Report Summary",
    description: "High-level overview and key findings"
  },
  {
    id: "sentiment",
    type: "sentiment",
    icon: MessageSquare,
    label: "Sentiment Analysis",
    description: "Quotes and sentiment scores"
  },
  {
    id: "skills-radar",
    type: "skills-radar",
    icon: TrendingUp,
    label: "Skills Radar",
    description: "Multi-dimensional capability assessment"
  },
  {
    id: "partners",
    type: "partners",
    icon: Users,
    label: "Partners List",
    description: "Recommended partners and vendors"
  },
  {
    id: "cost-breakdown",
    type: "cost-breakdown",
    icon: BarChart3,
    label: "Cost Breakdown",
    description: "Detailed cost analysis and breakdown"
  },
  {
    id: "metric",
    type: "metric",
    icon: Sparkles,
    label: "Custom Metric",
    description: "Display a custom metric or KPI"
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
            Drag C1 components to your report
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {C1_ELEMENTS.map((element) => {
            const Icon = element.icon;
            return (
              <Button
                key={element.id}
                variant="outline"
                className="w-full justify-start"
                onClick={() => addElement(element)}
              >
                <Icon className="mr-2 h-4 w-4" />
                <div className="text-left flex-1">
                  <div className="font-medium text-sm">{element.label}</div>
                  <div className="text-xs text-muted-foreground">{element.description}</div>
                </div>
              </Button>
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
