import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  Eye,
  LayoutDashboard,
  PenSquare,
  Play,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

const GRID_SIZE = 8;

const paletteItems = [
  {
    type: "text" as const,
    label: "Narrative",
    description: "Headings and explanatory copy for context",
    defaultSize: { width: 360, height: 160 },
    defaultProperties: {
      title: "Insight headline",
      description: "Summarise what changed in the data stream and why it matters.",
      textAlign: "left" as const,
      emphasis: "default" as const,
    },
  },
  {
    type: "metric" as const,
    label: "Metric card",
    description: "Highlight a key performance indicator with comparison",
    defaultSize: { width: 280, height: 160 },
    defaultProperties: {
      title: "Primary KPI",
      metricValue: "123",
      comparisonValue: "+12% vs last period",
      emphasis: "accent" as const,
    },
  },
  {
    type: "chart" as const,
    label: "Chart placeholder",
    description: "Bind to a c1 chart-ready data response",
    defaultSize: { width: 520, height: 320 },
    defaultProperties: {
      title: "Chart title",
      description: "Connect to c1 timeseries or categorical feed",
      chartVariant: "line" as const,
      binding: "",
    },
  },
  {
    type: "comparison" as const,
    label: "Comparison panel",
    description: "Contrast technologies, partners or time horizons",
    defaultSize: { width: 520, height: 240 },
    defaultProperties: {
      title: "Comparison",
      description: "Drop multiple c1 bindings to compare",
      layout: "side-by-side" as const,
    },
  },
  {
    type: "table" as const,
    label: "Table preview",
    description: "Render top rows from structured responses",
    defaultSize: { width: 520, height: 280 },
    defaultProperties: {
      title: "Tabular insight",
      description: "Select columns from the bound dataset",
      binding: "",
    },
  },
];

type PaletteItem = (typeof paletteItems)[number];

const elementThemes = ["Default", "On dark", "Signal", "Wireframe"] as const;
const deploymentAudiences = [
  "Internal operations",
  "Channel partners",
  "Technology vendors",
  "Executive stakeholders",
];

type CanvasElementType = PaletteItem["type"];

type ElementProperties = {
  title?: string;
  description?: string;
  metricValue?: string;
  comparisonValue?: string;
  textAlign?: "left" | "center" | "right";
  emphasis?: "default" | "accent" | "muted";
  binding?: string;
  layout?: "stacked" | "side-by-side" | "grid";
  chartVariant?: "line" | "bar" | "area" | "pie";
  releaseNote?: string;
};

interface CanvasElement {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  properties: ElementProperties;
  theme: (typeof elementThemes)[number];
}

type InteractionState =
  | {
      type: "drag";
      id: string;
      pointerId: number;
      offsetX: number;
      offsetY: number;
    }
  | {
      type: "resize";
      id: string;
      pointerId: number;
      startWidth: number;
      startHeight: number;
      originX: number;
      originY: number;
    };

const snapToGrid = (value: number) => Math.round(value / GRID_SIZE) * GRID_SIZE;

const getElementLabel = (type: CanvasElementType) =>
  paletteItems.find((item) => item.type === type)?.label ?? "Element";

export default function AdminDesigner() {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [enableSnap, setEnableSnap] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [interaction, setInteraction] = useState<InteractionState | null>(null);
  const [pointerActive, setPointerActive] = useState(false);
  const [projectName, setProjectName] = useState("Technology report canvas");
  const [projectDescription, setProjectDescription] = useState(
    "Design once, publish everywhere. Compose reports against the live c1 data model."
  );
  const [deploymentTargets, setDeploymentTargets] = useState<string[]>([
    deploymentAudiences[0],
    deploymentAudiences[2],
  ]);
  const [deployNotes, setDeployNotes] = useState("Highlight the biggest shifts for the upcoming briefing.");
  const canvasRef = useRef<HTMLDivElement | null>(null);

  const selectedElement = useMemo(
    () => elements.find((element) => element.id === selectedElementId) ?? null,
    [elements, selectedElementId]
  );

  const addElement = (item: PaletteItem) => {
    const canvas = canvasRef.current;
    const canvasBounds = canvas?.getBoundingClientRect();
    const x = canvasBounds ? snapToGrid(canvasBounds.width / 2 - item.defaultSize.width / 2) : 80;
    const y = canvasBounds ? snapToGrid(canvasBounds.height / 2 - item.defaultSize.height / 2) : 80;

    const element: CanvasElement = {
      id: crypto.randomUUID(),
      type: item.type,
      x: enableSnap ? snapToGrid(x) : x,
      y: enableSnap ? snapToGrid(y) : y,
      width: item.defaultSize.width,
      height: item.defaultSize.height,
      properties: item.defaultProperties,
      theme: "Default",
    };

    setElements((prev) => [...prev, element]);
    setSelectedElementId(element.id);
    toast.success(`${item.label} added to canvas`);
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === canvasRef.current) {
      setSelectedElementId(null);
    }
  };

  const startInteraction = (
    event: React.PointerEvent<HTMLDivElement>,
    elementId: string,
    interactionType: InteractionState["type"]
  ) => {
    if (previewMode) return;
    event.preventDefault();
    event.stopPropagation();
    const pointerId = event.pointerId;
    const element = elements.find((el) => el.id === elementId);
    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    if (!element || !canvasBounds) return;

    if (interactionType === "drag") {
      const elementBounds = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
      setInteraction({
        type: "drag",
        id: elementId,
        pointerId,
        offsetX: event.clientX - elementBounds.left,
        offsetY: event.clientY - elementBounds.top,
      });
    } else {
      setInteraction({
        type: "resize",
        id: elementId,
        pointerId,
        startWidth: element.width,
        startHeight: element.height,
        originX: event.clientX,
        originY: event.clientY,
      });
    }
    setPointerActive(true);
  };

  useEffect(() => {
    if (!interaction) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerId !== interaction.pointerId) return;
      const canvasBounds = canvasRef.current?.getBoundingClientRect();
      if (!canvasBounds) return;

      setElements((prev) =>
        prev.map((element) => {
          if (element.id !== interaction.id) return element;

          if (interaction.type === "drag") {
            const x = event.clientX - canvasBounds.left - interaction.offsetX;
            const y = event.clientY - canvasBounds.top - interaction.offsetY;
            const nextX = enableSnap ? snapToGrid(Math.max(0, x)) : Math.max(0, x);
            const nextY = enableSnap ? snapToGrid(Math.max(0, y)) : Math.max(0, y);
            return {
              ...element,
              x: nextX,
              y: nextY,
            };
          }

          const deltaX = event.clientX - interaction.originX;
          const deltaY = event.clientY - interaction.originY;
          const nextWidth = Math.max(160, interaction.startWidth + deltaX);
          const nextHeight = Math.max(120, interaction.startHeight + deltaY);

          return {
            ...element,
            width: enableSnap ? snapToGrid(nextWidth) : nextWidth,
            height: enableSnap ? snapToGrid(nextHeight) : nextHeight,
          };
        })
      );
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.pointerId === interaction.pointerId) {
        setInteraction(null);
        setPointerActive(false);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [interaction, enableSnap]);

  const updateElement = (elementId: string, updater: (element: CanvasElement) => CanvasElement) => {
    setElements((prev) => prev.map((element) => (element.id === elementId ? updater(element) : element)));
  };

  const removeElement = (elementId: string) => {
    setElements((prev) => prev.filter((element) => element.id !== elementId));
    if (selectedElementId === elementId) {
      setSelectedElementId(null);
    }
  };

  const duplicateElement = (elementId: string) => {
    const element = elements.find((item) => item.id === elementId);
    if (!element) return;
    const clone: CanvasElement = {
      ...element,
      id: crypto.randomUUID(),
      x: element.x + GRID_SIZE * 4,
      y: element.y + GRID_SIZE * 4,
    };
    setElements((prev) => [...prev, clone]);
    setSelectedElementId(clone.id);
    toast.success(`${getElementLabel(element.type)} duplicated`);
  };

  const toggleAudience = (audience: string) => {
    setDeploymentTargets((prev) =>
      prev.includes(audience) ? prev.filter((item) => item !== audience) : [...prev, audience]
    );
  };

  const alignSelected = (direction: "left" | "right" | "top" | "bottom" | "centerX" | "centerY") => {
    if (!selectedElement) return;
    const canvasBounds = canvasRef.current?.getBoundingClientRect();
    if (!canvasBounds) return;

    updateElement(selectedElement.id, (element) => {
      switch (direction) {
        case "left":
          return { ...element, x: enableSnap ? snapToGrid(0) : 0 };
        case "right":
          return {
            ...element,
            x: enableSnap
              ? snapToGrid(canvasBounds.width - element.width)
              : canvasBounds.width - element.width,
          };
        case "top":
          return { ...element, y: enableSnap ? snapToGrid(0) : 0 };
        case "bottom":
          return {
            ...element,
            y: enableSnap
              ? snapToGrid(canvasBounds.height - element.height)
              : canvasBounds.height - element.height,
          };
        case "centerX":
          return {
            ...element,
            x: enableSnap
              ? snapToGrid(canvasBounds.width / 2 - element.width / 2)
              : canvasBounds.width / 2 - element.width / 2,
          };
        case "centerY":
          return {
            ...element,
            y: enableSnap
              ? snapToGrid(canvasBounds.height / 2 - element.height / 2)
              : canvasBounds.height / 2 - element.height / 2,
          };
        default:
          return element;
      }
    });
  };

  const renderElement = (element: CanvasElement) => {
    const isSelected = element.id === selectedElementId;
    const baseCls = [
      "absolute",
      "rounded-lg",
      "border",
      "bg-background",
      "shadow-sm",
      "transition",
      previewMode ? "pointer-events-none" : "cursor-move",
      isSelected ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-primary/50",
    ];

    const content = renderElementPreview(element);

    return (
      <div
        key={element.id}
        role="button"
        tabIndex={0}
        style={{
          left: element.x,
          top: element.y,
          width: element.width,
          height: element.height,
        }}
        className={baseCls.join(" ")}
        onPointerDown={(event) => {
          setSelectedElementId(element.id);
          startInteraction(event, element.id, "drag");
        }}
      >
        <div className="h-full w-full overflow-hidden p-4">
          {content}
        </div>
        {!previewMode && (
          <div
            className="absolute bottom-0 right-0 h-5 w-5 cursor-se-resize"
            onPointerDown={(event) => {
              startInteraction(event, element.id, "resize");
            }}
          >
            <div className="absolute inset-0 border-b-2 border-r-2 border-dashed border-muted-foreground/50" />
          </div>
        )}
      </div>
    );
  };

  const deployLayout = () => {
    if (!deploymentTargets.length) {
      toast.error("Select at least one deployment audience");
      return;
    }

    const payload = {
      name: projectName,
      description: projectDescription,
      targets: deploymentTargets,
      releaseNotes: deployNotes,
      canvas: elements.map(({ id, ...rest }) => ({ ...rest, id })),
    };

    console.log("Deploying layout", payload);
    toast.success("Canvas queued for deployment");
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">Visual report builder</h1>
              <p className="text-muted-foreground">
                Arrange reusable insight modules and bind them to live c1 responses.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant={previewMode ? "default" : "outline"} onClick={() => setPreviewMode((prev) => !prev)}>
                <Eye className="mr-2 h-4 w-4" />
                {previewMode ? "Exit preview" : "Preview"}
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>
                    <Upload className="mr-2 h-4 w-4" /> Deploy canvas
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl">
                  <DialogHeader>
                    <DialogTitle>Deploy this canvas</DialogTitle>
                    <DialogDescription>
                      Lock the current layout and publish it to the selected audiences.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="project-name">Canvas name</Label>
                      <Input
                        id="project-name"
                        value={projectName}
                        onChange={(event) => setProjectName(event.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="project-description">Summary</Label>
                      <Textarea
                        id="project-description"
                        value={projectDescription}
                        onChange={(event) => setProjectDescription(event.target.value)}
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Audiences</Label>
                      <ToggleGroup
                        type="multiple"
                        className="flex flex-wrap justify-start gap-2"
                        value={deploymentTargets}
                        onValueChange={(value) => {
                          if (Array.isArray(value)) {
                            setDeploymentTargets(value);
                          }
                        }}
                      >
                        {deploymentAudiences.map((audience) => (
                          <ToggleGroupItem
                            key={audience}
                            value={audience}
                            aria-label={audience}
                            className="border"
                          >
                            {audience}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </div>
                    <div>
                      <Label htmlFor="deploy-notes">Release note</Label>
                      <Textarea
                        id="deploy-notes"
                        value={deployNotes}
                        onChange={(event) => setDeployNotes(event.target.value)}
                        rows={4}
                      />
                    </div>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base">Deployment preview</CardTitle>
                        <CardDescription>
                          A structured payload ready for the delivery pipeline.
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <pre className="whitespace-pre-wrap break-all rounded bg-muted/60 p-3 text-xs">
                          {JSON.stringify(
                            {
                              name: projectName,
                              targets: deploymentTargets,
                              elements: elements.map(({ type, x, y, width, height, properties, theme }) => ({
                                type,
                                x,
                                y,
                                width,
                                height,
                                properties,
                                theme,
                              })),
                            },
                            null,
                            2
                          )}
                        </pre>
                      </CardContent>
                    </Card>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button onClick={deployLayout}>
                      <Play className="mr-2 h-4 w-4" /> Deploy now
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Switch checked={showGrid} onCheckedChange={setShowGrid} id="toggle-grid" />
              <Label htmlFor="toggle-grid" className="font-normal">
                Show layout grid
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={enableSnap} onCheckedChange={setEnableSnap} id="toggle-snap" />
              <Label htmlFor="toggle-snap" className="font-normal">
                Snap to grid
              </Label>
            </div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide">
              <LayoutDashboard className="h-4 w-4" />
              {elements.length} module{elements.length === 1 ? "" : "s"} placed
            </div>
            {pointerActive && <div className="text-xs text-primary">Pointer locked for layout edit</div>}
          </div>
        </div>

        <div className="flex h-[calc(100vh-15rem)] gap-4">
          <Card className="w-[280px] flex-shrink-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Component library</CardTitle>
              <CardDescription>Curated building blocks for technology briefs.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-19rem)]">
                <div className="space-y-3 p-4">
                  {paletteItems.map((item) => (
                    <div key={item.type} className="rounded-lg border bg-card p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium leading-tight">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.description}</p>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => addElement(item)}>
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                        <span>W {item.defaultSize.width}px</span>
                        <span>H {item.defaultSize.height}px</span>
                        {item.defaultProperties.binding === "" && <Badge variant="outline">Data ready</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="relative flex-1">
            <div
              ref={canvasRef}
              className={`relative h-full w-full rounded-xl border bg-muted/30 ${
                showGrid
                  ? "bg-[linear-gradient(to_right,theme(colors.muted.DEFAULT)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.muted.DEFAULT)_1px,transparent_1px)] bg-[size:32px_32px]"
                  : ""
              }`}
              onClick={handleCanvasClick}
            >
              {elements.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center text-muted-foreground">
                  <PenSquare className="h-8 w-8" />
                  <div className="max-w-xs text-sm">
                    Start by adding modules from the library or paste a saved payload.
                  </div>
                  <Button variant="secondary" onClick={() => addElement(paletteItems[0])}>
                    <Plus className="mr-2 h-4 w-4" /> Drop a narrative block
                  </Button>
                </div>
              )}

              {elements.map((element) => renderElement(element))}
            </div>
          </div>

          <Card className="w-[320px] flex-shrink-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Inspector</CardTitle>
              <CardDescription>
                Configure content, bindings and visual treatments per module.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[calc(100vh-19rem)]">
                <div className="space-y-4 p-4">
                  {selectedElement ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">
                            {getElementLabel(selectedElement.type)}
                          </p>
                          <p className="text-xs text-muted-foreground">{selectedElement.type}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => duplicateElement(selectedElement.id)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeElement(selectedElement.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <Separator />
                      <Tabs defaultValue="content" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                          <TabsTrigger value="content">Content</TabsTrigger>
                          <TabsTrigger value="layout">Layout</TabsTrigger>
                        </TabsList>
                        <TabsContent value="content" className="space-y-3 pt-3">
                          {renderContentInspector(selectedElement, updateElement)}
                        </TabsContent>
                        <TabsContent value="layout" className="space-y-3 pt-3">
                          {renderLayoutInspector(selectedElement, updateElement)}
                        </TabsContent>
                      </Tabs>
                      <Separator />
                      <div className="space-y-2">
                        <Label>Quick alignment</Label>
                        <div className="grid grid-cols-3 gap-2">
                          <Button variant="outline" size="icon" onClick={() => alignSelected("left")}>
                            <AlignLeft className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => alignSelected("centerX")}>
                            <AlignCenterHorizontal className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => alignSelected("right")}>
                            <AlignRight className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => alignSelected("top")}>
                            <ArrowUpToLine className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => alignSelected("centerY")}>
                            <AlignCenterVertical className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" onClick={() => alignSelected("bottom")}>
                            <ArrowDownToLine className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-muted-foreground">
                      <LayoutDashboard className="h-8 w-8" />
                      <p className="text-sm">Select a module on the canvas to edit its details.</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

function renderElementPreview(element: CanvasElement) {
  const { properties } = element;
  switch (element.type) {
    case "text": {
      const title = properties.title?.trim() || "Add a title";
      const description = properties.description?.trim() || "Describe the insight";
      return (
        <div className="flex h-full flex-col justify-center gap-2">
          <h3 className="text-lg font-semibold leading-tight" style={{ textAlign: properties.textAlign }}>{title}</h3>
          <p className="text-sm text-muted-foreground" style={{ textAlign: properties.textAlign }}>{description}</p>
        </div>
      );
    }
    case "metric": {
      const label = properties.title?.trim() || "Key metric";
      const metric = properties.metricValue?.trim() || "--";
      const comparison = properties.comparisonValue?.trim() || "Add comparison";
      return (
        <div className="flex h-full flex-col justify-center gap-1">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
          <div className="text-3xl font-bold">{metric}</div>
          <p className="text-xs text-muted-foreground">{comparison}</p>
        </div>
      );
    }
    case "chart": {
      const title = properties.title?.trim() || "Chart title";
      const binding = properties.binding?.trim();
      return (
        <div className="flex h-full flex-col justify-between">
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">Variant: {properties.chartVariant}</p>
          </div>
          <div className="flex h-32 items-center justify-center rounded-md border border-dashed border-muted-foreground/50 text-xs text-muted-foreground">
            {binding ? (
              <>
                <span>Bound to</span>
                <Badge className="ml-1">{binding}</Badge>
              </>
            ) : (
              <span>Bind to a c1 data stream</span>
            )}
          </div>
        </div>
      );
    }
    case "comparison": {
      const title = properties.title?.trim() || "Comparison";
      const layout = properties.layout ?? "side-by-side";
      return (
        <div className="flex h-full flex-col gap-3">
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">Layout: {layout}</p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 rounded-md border border-dashed border-muted-foreground/50 p-3 text-xs text-muted-foreground">
            <div className="space-y-1">
              <p className="font-medium">Entity A</p>
              <p>Drop binding</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium">Entity B</p>
              <p>Drop binding</p>
            </div>
          </div>
        </div>
      );
    }
    case "table": {
      const title = properties.title?.trim() || "Tabular insight";
      const description = properties.description?.trim() || "Summarise the dataset";
      const binding = properties.binding?.trim();
      return (
        <div className="flex h-full flex-col gap-2">
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div className="flex-1 rounded-md border border-dashed border-muted-foreground/50 p-3 text-xs text-muted-foreground">
            {binding ? (
              <>
                <span>c1 dataset preview</span>
                <Badge className="ml-1">{binding}</Badge>
              </>
            ) : (
              <span>Bind to a c1 dataset</span>
            )}
          </div>
        </div>
      );
    }
    default:
      return <div />;
  }
}

function renderContentInspector(
  element: CanvasElement,
  updateElement: (id: string, updater: (element: CanvasElement) => CanvasElement) => void
) {
  const handleChange = <K extends keyof ElementProperties>(key: K, value: ElementProperties[K]) => {
    updateElement(element.id, (current) => ({
      ...current,
      properties: {
        ...current.properties,
        [key]: value,
      },
    }));
  };

  switch (element.type) {
    case "text":
      return (
        <>
          <div className="space-y-1">
            <Label htmlFor="text-title">Headline</Label>
            <Input
              id="text-title"
              value={element.properties.title ?? ""}
              onChange={(event) => handleChange("title", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="text-description">Supporting copy</Label>
            <Textarea
              id="text-description"
              value={element.properties.description ?? ""}
              onChange={(event) => handleChange("description", event.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-1">
            <Label>Alignment</Label>
            <Select
              value={element.properties.textAlign ?? "left"}
              onValueChange={(value) => handleChange("textAlign", value as ElementProperties["textAlign"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select alignment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="center">Center</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      );
    case "metric":
      return (
        <>
          <div className="space-y-1">
            <Label htmlFor="metric-title">Label</Label>
            <Input
              id="metric-title"
              value={element.properties.title ?? ""}
              onChange={(event) => handleChange("title", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="metric-value">Value</Label>
            <Input
              id="metric-value"
              value={element.properties.metricValue ?? ""}
              onChange={(event) => handleChange("metricValue", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="metric-comparison">Comparison</Label>
            <Input
              id="metric-comparison"
              value={element.properties.comparisonValue ?? ""}
              onChange={(event) => handleChange("comparisonValue", event.target.value)}
            />
          </div>
        </>
      );
    case "chart":
      return (
        <>
          <div className="space-y-1">
            <Label htmlFor="chart-title">Title</Label>
            <Input
              id="chart-title"
              value={element.properties.title ?? ""}
              onChange={(event) => handleChange("title", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="chart-binding">c1 binding</Label>
            <Input
              id="chart-binding"
              value={element.properties.binding ?? ""}
              onChange={(event) => handleChange("binding", event.target.value)}
              placeholder="e.g. technology_performance.timeseries"
            />
          </div>
          <div className="space-y-1">
            <Label>Variant</Label>
            <Select
              value={element.properties.chartVariant ?? "line"}
              onValueChange={(value) => handleChange("chartVariant", value as ElementProperties["chartVariant"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select chart variant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="line">Line</SelectItem>
                <SelectItem value="bar">Bar</SelectItem>
                <SelectItem value="area">Area</SelectItem>
                <SelectItem value="pie">Pie</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      );
    case "comparison":
      return (
        <>
          <div className="space-y-1">
            <Label htmlFor="comparison-title">Title</Label>
            <Input
              id="comparison-title"
              value={element.properties.title ?? ""}
              onChange={(event) => handleChange("title", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="comparison-description">Narrative</Label>
            <Textarea
              id="comparison-description"
              value={element.properties.description ?? ""}
              onChange={(event) => handleChange("description", event.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-1">
            <Label>Layout</Label>
            <Select
              value={element.properties.layout ?? "side-by-side"}
              onValueChange={(value) => handleChange("layout", value as ElementProperties["layout"])}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select layout" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="side-by-side">Side by side</SelectItem>
                <SelectItem value="stacked">Stacked</SelectItem>
                <SelectItem value="grid">Grid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </>
      );
    case "table":
      return (
        <>
          <div className="space-y-1">
            <Label htmlFor="table-title">Title</Label>
            <Input
              id="table-title"
              value={element.properties.title ?? ""}
              onChange={(event) => handleChange("title", event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="table-description">Description</Label>
            <Textarea
              id="table-description"
              value={element.properties.description ?? ""}
              onChange={(event) => handleChange("description", event.target.value)}
              rows={3}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="table-binding">c1 binding</Label>
            <Input
              id="table-binding"
              value={element.properties.binding ?? ""}
              onChange={(event) => handleChange("binding", event.target.value)}
              placeholder="e.g. comparative_snapshot.rows"
            />
          </div>
        </>
      );
    default:
      return null;
  }
}

function renderLayoutInspector(
  element: CanvasElement,
  updateElement: (id: string, updater: (element: CanvasElement) => CanvasElement) => void
) {
  const handleDimensionChange = (key: "width" | "height", value: number) => {
    updateElement(element.id, (current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleThemeChange = (theme: CanvasElement["theme"]) => {
    updateElement(element.id, (current) => ({
      ...current,
      theme,
    }));
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="layout-width">Width (px)</Label>
          <Input
            id="layout-width"
            type="number"
            value={Math.round(element.width)}
            onChange={(event) => handleDimensionChange("width", Number(event.target.value))}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="layout-height">Height (px)</Label>
          <Input
            id="layout-height"
            type="number"
            value={Math.round(element.height)}
            onChange={(event) => handleDimensionChange("height", Number(event.target.value))}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label>Theme</Label>
        <Select value={element.theme} onValueChange={(value) => handleThemeChange(value as CanvasElement["theme"])}>
          <SelectTrigger>
            <SelectValue placeholder="Select theme" />
          </SelectTrigger>
          <SelectContent>
            {elementThemes.map((theme) => (
              <SelectItem key={theme} value={theme}>
                {theme}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label>Position</Label>
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div className="rounded-md border bg-muted/40 p-2">
            X: {Math.round(element.x)}px
          </div>
          <div className="rounded-md border bg-muted/40 p-2">
            Y: {Math.round(element.y)}px
          </div>
        </div>
      </div>
    </div>
  );
}
