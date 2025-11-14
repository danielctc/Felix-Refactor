import { useState, ChangeEvent } from "react";
import { DndContext, DragEndEvent, DragOverlay } from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { ComponentLibrary } from "./ComponentLibrary";
import { DesignCanvas } from "./DesignCanvas";
import { ComponentConfigPanel } from "./ComponentConfigPanel";
import { DataSourceBrowser } from "./DataSourceBrowser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, Eye, BarChart, FolderOpen, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { ReportBentoComponent, ComponentLibraryItem, DataSource } from "./types";
import { SaveTemplateDialog } from "./SaveTemplateDialog";
import { LoadTemplateDialog } from "./LoadTemplateDialog";
import { useLayoutTemplates, useSaveLayoutTemplate, useApplyLayoutTemplate, useDeleteLayoutTemplate } from "./hooks";

interface ReportLayoutDesignerProps {
  layoutId?: string;
  onSave?: (layoutId: string) => void;
}

export function ReportLayoutDesigner({
  layoutId,
  onSave,
}: ReportLayoutDesignerProps) {
  const { toast } = useToast();
  const [layoutName, setLayoutName] = useState("Untitled Layout");
  const [components, setComponents] = useState<ReportBentoComponent[]>([]);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);
  const [showDataBrowser, setShowDataBrowser] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [showLoadTemplate, setShowLoadTemplate] = useState(false);

  const pageRoute = "/report-designer";
  const { data: templates = [] } = useLayoutTemplates(pageRoute);
  const saveTemplate = useSaveLayoutTemplate();
  const applyTemplate = useApplyLayoutTemplate();
  const deleteTemplate = useDeleteLayoutTemplate();

  const selectedComponent = components.find((c) => c.id === selectedComponentId);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    console.log('Drag end:', { active: active.id, over: over?.id });

    // Check if dragging from library
    if (active.id.toString().startsWith("library-")) {
      const libraryItem = active.data.current as ComponentLibraryItem;

      const newComponent: ReportBentoComponent = {
        id: crypto.randomUUID(),
        layout_id: layoutId || "",
        component_type: libraryItem.type,
        component_config: libraryItem.defaultConfig,
        data_source: {},
        grid_position: {
          ...libraryItem.defaultGridPosition,
          order: components.length,
        },
        styling: {},
        is_active: true,
      };

      setComponents([...components, newComponent]);
      toast({
        title: "Component added",
        description: `${libraryItem.label} added to canvas`,
      });
      return;
    }

    // Reordering existing components
    if (over && active.id !== over.id) {
      const oldIndex = components.findIndex((c) => c.id === active.id);
      const newIndex = components.findIndex((c) => c.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        setComponents(arrayMove(components, oldIndex, newIndex));
      }
    }
  };

  const handleComponentDoubleClick = (libraryItem: ComponentLibraryItem) => {
    const newComponent: ReportBentoComponent = {
      id: crypto.randomUUID(),
      layout_id: layoutId || "",
      component_type: libraryItem.type,
      component_config: libraryItem.defaultConfig,
      data_source: {},
      grid_position: {
        ...libraryItem.defaultGridPosition,
        order: components.length,
      },
      styling: {},
      is_active: true,
    };

    setComponents([...components, newComponent]);
    toast({
      title: "Component added",
      description: `${libraryItem.label} added to canvas`,
    });
  };

  const handleUpdateComponent = (
    componentId: string,
    updates: Partial<ReportBentoComponent>
  ) => {
    setComponents(
      components.map((c) => (c.id === componentId ? { ...c, ...updates } : c))
    );
  };

  const handleDataSourceSelect = (dataSource: DataSource) => {
    if (selectedComponentId) {
      handleUpdateComponent(selectedComponentId, { data_source: dataSource });
      setShowDataBrowser(false);
    }
  };

  const handleSaveTemplate = async (name: string, description: string) => {    
    await saveTemplate.mutateAsync({
      name,
      description,
      pageRoute: pageRoute,
      layout: components as any,
    });
  };

  const handleApplyTemplate = async (templateId: string) => {
    await applyTemplate.mutateAsync({ templateId, pageRoute });
  };

  const handleDeleteTemplate = async (templateId: string) => {
    await deleteTemplate.mutateAsync(templateId);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        toast({
          title: "Error",
          description: "You must be logged in to save layouts",
          variant: "destructive",
        });
        return;
      }

      // Save layout
      const layoutData: any = {
        name: layoutName,
        page_structure: {
          columns: 12,
          components: components.map((c) => c.id),
        },
        created_by: user.id,
        is_active: true,
      };

      if (layoutId) {
        layoutData.id = layoutId;
      }

      const { data: layout, error: layoutError } = (await supabase
        .from("report_layouts" as any)
        .upsert(layoutData)
        .select()
        .single()) as { data: any; error: any };

      if (layoutError) {
        console.error("Layout save error:", layoutError);
        if (layoutError.code === '42501') {
          throw new Error("Permission denied: You don't have admin privileges to save layouts.");
        }
        throw new Error(`Failed to save layout: ${layoutError.message}`);
      }

      // Save components
      const { error: componentsError } = await supabase
        .from("report_components" as any)
        .upsert(
          components.map((c) => ({
            id: c.id,
            layout_id: layout.id,
            component_type: c.component_type,
            component_config: c.component_config as any,
            data_source: c.data_source as any,
            grid_position: c.grid_position as any,
            styling: c.styling as any,
            is_active: c.is_active,
          }))
        );

      if (componentsError) {
        console.error("Components save error:", componentsError);
        if (componentsError.code === '42501') {
          throw new Error("Permission denied: You don't have admin privileges to save components.");
        }
        throw new Error(`Failed to save components: ${componentsError.message}`);
      }

      toast({
        title: "Layout saved",
        description: `Your layout "${layoutName}" has been saved successfully`,
      });

      onSave?.(layout.id);
    } catch (error) {
      console.error("Error saving layout:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to save layout";
      toast({
        title: "Error saving layout",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Top Toolbar */}
      <div className="border-b p-4 flex items-center gap-4">
        <Input
          value={layoutName}
          onChange={(e) => {
            setLayoutName((e.target as any).value);
          }}
          className="max-w-xs"
          placeholder="Layout name"
        />
        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => setShowLoadTemplate(true)}>
          <FolderOpen className="h-4 w-4 mr-2" />
          Load Template
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowSaveTemplate(true)}>
          <Download className="h-4 w-4 mr-2" />
          Save as Template
        </Button>
        <Button variant="outline" size="sm" onClick={() => setShowDataBrowser(!showDataBrowser)}>
          <BarChart className="h-4 w-4 mr-2" />
          Data Sources
        </Button>
        <Button variant="outline" size="sm">
          <Eye className="h-4 w-4 mr-2" />
          Preview
        </Button>
        <Button size="sm" onClick={handleSave} disabled={isSaving}>
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? "Saving..." : "Save Layout"}
        </Button>
      </div>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        <DndContext onDragEnd={handleDragEnd}>
          {/* Left: Component Library */}
          <div className="w-64 border-r overflow-hidden flex-shrink-0">
            <ComponentLibrary onComponentDoubleClick={handleComponentDoubleClick} />
          </div>

          {/* Center: Canvas */}
          <div className="flex-1 overflow-hidden">
            <DesignCanvas
              components={components}
              onComponentsChange={setComponents}
              selectedComponentId={selectedComponentId}
              onSelectComponent={setSelectedComponentId}
            />
          </div>

          {/* Right: Config Panel or Data Browser */}
          <div className="w-80 border-l overflow-hidden flex-shrink-0">
            {showDataBrowser ? (
              <DataSourceBrowser
                onSelect={handleDataSourceSelect}
                selectedSource={selectedComponent?.data_source || null}
              />
            ) : (
              <ComponentConfigPanel
                component={selectedComponent || null}
                onUpdate={(updates) => {
                  if (selectedComponentId) {
                    handleUpdateComponent(selectedComponentId, updates);
                  }
                }}
                onClose={() => setSelectedComponentId(null)}
              />
            )}
          </div>
        </DndContext>
      </div>

      <SaveTemplateDialog
        open={showSaveTemplate}
        onOpenChange={setShowSaveTemplate}
        onSave={handleSaveTemplate}
        currentLayout={components as any}
      />

      <LoadTemplateDialog
        open={showLoadTemplate}
        onOpenChange={setShowLoadTemplate}
        templates={templates}
        onApply={handleApplyTemplate}
        onDelete={handleDeleteTemplate}
      />
    </div>
  );
}
