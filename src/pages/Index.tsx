import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { Award, Users, Edit, Save, X, Plus, Monitor, Tablet, Smartphone, FolderOpen } from "lucide-react";
import { useState, useEffect } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  rectSortingStrategy,
} from '@dnd-kit/sortable';

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardHero } from "@/components/DashboardHero";
import { DashboardQuickActions } from "@/components/DashboardQuickActions";
import { HeroArtwork } from "@/components/HeroArtwork";
import { ReportsInProgress } from "@/components/ReportsInProgress";
import { useAppSettings } from "@/components/useAppSettings";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useReports } from "@/features/reports/hooks";
import { FeaturedReports } from "@/features/reports/FeaturedReports";
import { AdSlot } from "@/features/advertisements";
import { AnalyticsSnapshot } from "@/components/report-studio/AnalyticsSnapshot";
import { cn } from "@/lib/utils";
import { 
  useBentoLayout, 
  useUpdateBentoOrder, 
  useDuplicateBentoComponent,
  useLayoutTemplates,
  useSaveLayoutTemplate,
  useApplyLayoutTemplate,
  useDeleteLayoutTemplate,
  BentoComponent, 
  SortableInPlaceWrapper, 
  ComponentSettingsDialog, 
  ComponentLibraryPanel 
} from "@/features/bento-layout";
import { SaveTemplateDialog } from "@/features/bento-layout/SaveTemplateDialog";
import { LoadTemplateDialog } from "@/features/bento-layout/LoadTemplateDialog";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { toast } from "sonner";

interface RecentReportsProps {
  className?: string;
}

function RecentReports({ className }: RecentReportsProps) {
  const { data: reports = [], isPending } = useReports();
  const recentReports = reports.slice(0, 4);
  const gridClasses = cn("grid gap-4 md:grid-cols-2", className);

  if (isPending) {
    return (
      <div className={gridClasses}>
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="border-dashed">
            <CardHeader className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-48" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (recentReports.length === 0) {
    return (
      <div className={gridClasses}>
        <Card className="border-dashed md:col-span-2">
          <CardHeader>
            <CardTitle>No reports yet</CardTitle>
            <CardDescription>
              Get started by creating your first report from the{" "}
              <Link to="/reports/templates" className="underline text-primary">
                templates gallery
              </Link>
              .
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className={gridClasses}>
      {recentReports.map((report) => (
        <Link key={report.slug} to={`/d/${report.slug}`}>
          <Card className="transition-all hover:border-primary/50 cursor-pointer h-full">
            <CardHeader className="space-y-1 pb-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base line-clamp-1">{report.title}</CardTitle>
              </div>
              <CardDescription className="line-clamp-2">
                {(report.content as any)?.summary || "View this report"}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Created {report.created_at ? formatDistanceToNow(new Date(report.created_at), { addSuffix: true }) : 'recently'}
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

interface IndexContentProps {
  previewMode: "desktop" | "tablet" | "mobile";
  setPreviewMode: (mode: "desktop" | "tablet" | "mobile") => void;
  isEditMode: boolean;
  setIsEditMode: (mode: boolean) => void;
}

function IndexContent({ previewMode, setPreviewMode, isEditMode, setIsEditMode }: IndexContentProps) {
  const { isAdmin } = useRequireAdmin();
  const [showComponentLibrary, setShowComponentLibrary] = useState(false);
  const [editingComponent, setEditingComponent] = useState<BentoComponent | null>(null);
  const [localLayout, setLocalLayout] = useState<BentoComponent[]>([]);
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [showLoadTemplateDialog, setShowLoadTemplateDialog] = useState(false);
  
  const { data: appSettings, isPending: settingsPending } = useAppSettings();
  const { data: bentoLayout, isLoading: bentoLoading } = useBentoLayout();
  const updateOrder = useUpdateBentoOrder();
  const duplicateComponent = useDuplicateBentoComponent();
  const { data: templates = [] } = useLayoutTemplates();
  const saveTemplate = useSaveLayoutTemplate();
  const applyTemplate = useApplyLayoutTemplate();
  const deleteTemplate = useDeleteLayoutTemplate();

  const sensors = useSensors(useSensor(PointerSensor));

  // Sync local layout with fetched data
  useEffect(() => {
    if (bentoLayout) {
      setLocalLayout(bentoLayout);
    }
  }, [bentoLayout]);

  const hasUnsavedChanges = JSON.stringify(localLayout) !== JSON.stringify(bentoLayout);

  const dashboardHeroImageUrl =
    appSettings?.dashboardHeroImageUrl ?? appSettings?.heroImageUrl ?? undefined;
  const dashboardHeroImageAlt =
    appSettings?.dashboardHeroImageAlt ?? appSettings?.heroImageAlt ?? "Felix dashboard hero";
  const dashboardSecondaryImageUrl =
    appSettings?.dashboardSecondaryImageUrl ??
    appSettings?.landingSecondaryImageUrl ??
    appSettings?.heroImageUrl ??
    undefined;
  const dashboardSecondaryImageAlt =
    appSettings?.dashboardSecondaryImageAlt ??
    appSettings?.landingSecondaryImageAlt ??
    appSettings?.heroImageAlt ??
    "Felix dashboard tile";

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setLocalLayout((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        
        const newItems = arrayMove(items, oldIndex, newIndex);
        
        return newItems.map((item, index) => ({
          ...item,
          display_order: index + 1,
        }));
      });
    }
  };

  const handleSaveLayout = () => {
    updateOrder.mutate(localLayout, {
      onSuccess: () => {
        toast.success("Layout saved successfully!");
        setIsEditMode(false);
      },
    });
  };

  const handleCancelEdit = () => {
    if (hasUnsavedChanges) {
      // For now, just discard changes without confirmation
      // TODO: Add proper confirmation dialog using AlertDialog component
      setLocalLayout(bentoLayout || []);
      setIsEditMode(false);
    } else {
      setIsEditMode(false);
    }
  };

  const handleEditComponent = (component: BentoComponent) => {
    setEditingComponent(component);
  };

  const handleDeleteComponent = (component: BentoComponent) => {
    // Direct deletion without confirmation
    // TODO: Add proper confirmation dialog using AlertDialog component
    setLocalLayout((prev) => prev.filter((c) => c.id !== component.id));
    toast.success("Component removed. Remember to save your changes!");
  };

  const handleDuplicateComponent = (component: BentoComponent) => {
    // Direct duplication without confirmation
    // TODO: Add proper confirmation dialog using AlertDialog component
    duplicateComponent.mutate(component.id);
  };

  const handleSaveComponentSettings = (updatedComponent: BentoComponent) => {
    setLocalLayout((prev) =>
      prev.map((c) => (c.id === updatedComponent.id ? updatedComponent : c))
    );
    toast.success("Component updated. Remember to save the layout!");
  };

  const handleSaveTemplate = (name: string, description: string) => {
    saveTemplate.mutate({
      name,
      description,
      pageRoute: '/home',
      layout: localLayout,
    });
  };

  const handleApplyTemplate = (templateId: string) => {
    applyTemplate.mutate({
      templateId,
      pageRoute: '/home',
    });
  };

  const handleDeleteTemplate = (templateId: string) => {
    deleteTemplate.mutate(templateId);
  };

  // Component mapping - maps component_id to actual JSX
  const renderBentoComponent = (component: BentoComponent): React.ReactElement | null => {
    const componentId = component.component_id;
    const order = component.display_order;
    const gridSpan = component.grid_span;
    const animationDelay = `${order * 50 + 50}ms`;
    const baseClasses = `animate-fade-in`;
    const animationStyle = { animationDelay, animationFillMode: 'both' as const };
    const style = { ...animationStyle, order } as React.CSSProperties;

    const content = (() => {

    switch (componentId) {
      case 'hero-welcome':
        return (
          <div className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <DashboardHero className="h-full" />
          </div>
        );

      case 'hero-video':
        return (
          <div className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <div className="relative h-full overflow-hidden rounded-3xl">
              <HeroArtwork
                imageUrl={component?.image_url ?? dashboardHeroImageUrl}
                videoUrl={component?.video_url ?? appSettings?.heroVideoUrl ?? undefined}
                imageAlt={component?.image_alt ?? dashboardHeroImageAlt}
                isLoading={settingsPending}
                size="fill"
                className="h-full shadow-lg"
              />
              <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 max-w-sm rounded-2xl bg-background/85 backdrop-blur-sm px-4 py-3 text-xs text-muted-foreground">
                <span className="text-sm font-semibold text-foreground">Latest analyst walkthrough</span>
                <span>Watch the newest build pattern and borrow its prompts for your next report.</span>
              </div>
            </div>
          </div>
        );

      case 'evidence-runway':
        return (
          <div className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <div className="relative h-full overflow-hidden rounded-3xl">
              <HeroArtwork
                imageUrl={component?.image_url ?? dashboardSecondaryImageUrl}
                imageAlt={component?.image_alt ?? dashboardSecondaryImageAlt}
                isLoading={settingsPending}
                size="portrait"
                className="h-full shadow-lg"
              />
              <div className="pointer-events-none absolute inset-x-6 bottom-6 z-10 flex flex-col gap-1 rounded-2xl bg-background/85 backdrop-blur-sm px-4 py-3 text-xs text-muted-foreground">
                <span className="text-sm font-semibold text-foreground">Evidence runway</span>
                <span>Track telemetry, partner sentiment, and source freshness without leaving this workspace.</span>
              </div>
            </div>
          </div>
        );

      case 'quick-start-templates':
        return (
          <section className={`${baseClasses} ${gridSpan} flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md hover-scale`} style={style} data-bento={componentId}>
            <div className="space-y-3">
              <Badge variant="outline" className="border-primary/40 text-primary">
                Build faster
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight">Quick starts & templates</h2>
              <p className="text-sm text-muted-foreground">
                Launch comparison, vendor, technology, and practice flows pre-loaded with analyst guardrails.
              </p>
            </div>
            <div className="mt-6 flex-1 overflow-y-auto">
              <DashboardQuickActions className="space-y-6" maxFeatured={2} maxQuickStart={4} />
            </div>
          </section>
        );

      case 'analyst-pick':
        return (
          <section className={`${baseClasses} ${gridSpan} rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
            <FeaturedReports
              type="analyst_pick"
              title="Analyst Pick"
              icon={<Award className="h-5 w-5 text-primary" />}
              limit={3}
              className="space-y-6"
            />
          </section>
        );

      case 'analytics-snapshot':
        return (
          <div className={`${baseClasses} ${gridSpan}`} style={style} data-bento={componentId}>
            <AnalyticsSnapshot className="h-full" />
          </div>
        );

      case 'community-pick':
        return (
          <section className={`${baseClasses} ${gridSpan} rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
            <FeaturedReports
              type="community_pick"
              title="Community Pick"
              icon={<Users className="h-5 w-5 text-primary" />}
              limit={3}
              className="space-y-6"
            />
          </section>
        );

      case 'getting-started':
        return (
          <aside className={`${baseClasses} ${gridSpan} flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md`} style={style} data-bento={componentId}>
            <div className="space-y-3">
              <Badge variant="outline" className="border-accent/40 text-accent-foreground">
                Resources
              </Badge>
              <h3 className="text-xl font-semibold tracking-tight">Getting Started</h3>
              <p className="text-sm text-muted-foreground">
                New to Felix? Learn how to build powerful reports with our comprehensive guides and video tutorials.
              </p>
            </div>
            <div className="mt-6 space-y-3">
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <Link to="/reports/templates">
                  <span className="mr-2">📊</span> Create Report
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <Link to="/dashboards">
                  <span className="mr-2">📈</span> Launch Felix
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start hover-scale" asChild>
                <a href="https://docs.canvas-lens.com" target="_blank" rel="noopener noreferrer">
                  <span className="mr-2">📚</span> Launch Felix
                </a>
              </Button>
            </div>
          </aside>
        );

      case 'recent-reports':
        return (
          <section className={`${baseClasses} ${gridSpan} flex flex-col rounded-3xl border bg-card/90 p-6 shadow-md`} style={style} data-bento={componentId}>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold tracking-tight">Recent reports</h2>
              <p className="text-sm text-muted-foreground">
                Recently stored deliverables from this workspace. Open the reports page to export, email, or refresh them.
              </p>
            </div>
            <div className="mt-6">
              <RecentReports />
            </div>
          </section>
        );

      case 'reports-in-progress':
        return (
          <section className={`${baseClasses} ${gridSpan} rounded-3xl`} style={style} data-bento={componentId}>
            <ReportsInProgress />
          </section>
        );

      case 'partner-spotlight':
        return (
          <aside className={`${baseClasses} ${gridSpan} flex flex-col justify-between rounded-3xl border bg-card/80 p-6 shadow-md`} style={style} data-bento={componentId}>
            <div className="space-y-3">
              <Badge variant="outline" className="border-secondary/40 text-secondary-foreground">
                Partner spotlight
              </Badge>
              <h3 className="text-xl font-semibold tracking-tight">Activate trusted delivery partners</h3>
              <p className="text-sm text-muted-foreground">
                Sponsored placements are capped and reviewed by analysts. Surface the next best partner for each report.
              </p>
            </div>
            <AdSlot placement="dashboard-hero" className="mt-6 flex justify-center" />
          </aside>
        );

      default:
        return null;
    }
  })();

    if (!content) return null;

    if (isEditMode) {
      return (
        <SortableInPlaceWrapper
          key={component.id}
          component={component}
          onEdit={handleEditComponent}
          onDelete={handleDeleteComponent}
          onDuplicate={handleDuplicateComponent}
        >
          {content}
        </SortableInPlaceWrapper>
      );
    }

    return content;
  };

  return (
    <>
      {/* Edit Mode Controls - Only visible to admins */}
      {isAdmin && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3">
          {isEditMode && (
            <div className="flex flex-col gap-2 bg-card/95 backdrop-blur-sm border rounded-lg p-4 shadow-xl">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-semibold text-sm">Preview Mode</h3>
              </div>
              <ToggleGroup type="single" value={previewMode} onValueChange={(v) => v && setPreviewMode(v as any)} size="sm">
                <ToggleGroupItem value="desktop" aria-label="Desktop view">
                  <Monitor className="h-4 w-4" />
                </ToggleGroupItem>
                <ToggleGroupItem value="tablet" aria-label="Tablet view">
                  <Tablet className="h-4 w-4" />
                </ToggleGroupItem>
                <ToggleGroupItem value="mobile" aria-label="Mobile view">
                  <Smartphone className="h-4 w-4" />
                </ToggleGroupItem>
              </ToggleGroup>
              {hasUnsavedChanges && (
                <Badge variant="destructive" className="text-xs">Unsaved changes</Badge>
              )}
              <div className="flex gap-2 pt-2">
                <Button size="sm" variant="outline" onClick={() => setShowComponentLibrary(!showComponentLibrary)}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowLoadTemplateDialog(true)}>
                  <FolderOpen className="h-4 w-4 mr-1" />
                  Load
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowSaveTemplateDialog(true)}>
                  <Save className="h-4 w-4 mr-1" />
                  Save As
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancelEdit}>
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSaveLayout} disabled={!hasUnsavedChanges}>
                  <Save className="h-4 w-4 mr-1" />
                  Save
                </Button>
              </div>
            </div>
          )}
          <Button
            size="lg"
            className="shadow-xl"
            onClick={() => isEditMode ? handleSaveLayout() : setIsEditMode(true)}
          >
            {isEditMode ? <Save className="h-5 w-5 mr-2" /> : <Edit className="h-5 w-5 mr-2" />}
            {isEditMode ? 'Save Layout' : 'Edit Layout'}
          </Button>
        </div>
      )}

      {/* Component Library Panel */}
      {isEditMode && showComponentLibrary && (
        <ComponentLibraryPanel
          onAddComponent={(id) => {
            toast.info("Component library coming soon!");
            setShowComponentLibrary(false);
          }}
          onClose={() => setShowComponentLibrary(false)}
          existingComponentIds={localLayout.map((c) => c.component_id)}
        />
      )}

      {/* Component Settings Dialog */}
      <ComponentSettingsDialog
        component={editingComponent}
        open={editingComponent !== null}
        onOpenChange={(open) => !open && setEditingComponent(null)}
        onSave={handleSaveComponentSettings}
      />

      {/* Template Dialogs */}
      <SaveTemplateDialog
        open={showSaveTemplateDialog}
        onOpenChange={setShowSaveTemplateDialog}
        onSave={handleSaveTemplate}
        currentLayout={localLayout}
      />

      <LoadTemplateDialog
        open={showLoadTemplateDialog}
        onOpenChange={setShowLoadTemplateDialog}
        templates={templates}
        onApply={handleApplyTemplate}
        onDelete={handleDeleteTemplate}
      />

      {isEditMode && (
        <div className="absolute inset-0 pointer-events-none bg-grid-primary/5 z-0" />
      )}
      {bentoLoading || !bentoLayout ? (
        // Show loading skeletons while fetching layout
        Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="animate-pulse" style={{ order: i + 1 }}>
            <Skeleton className="h-full w-full rounded-3xl min-h-[240px]" />
          </div>
        ))
      ) : isEditMode ? (
        // Edit mode with drag and drop
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={localLayout.map((c) => c.id)} strategy={rectSortingStrategy}>
            {localLayout.map((component) => renderBentoComponent(component))}
          </SortableContext>
        </DndContext>
      ) : (
        // Normal view mode
        localLayout.map((component) => renderBentoComponent(component))
      )}
    </>
  );
}

const Index = () => {
  const [previewMode, setPreviewMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [isEditMode, setIsEditMode] = useState(false);

  return (
    <DashboardLayout 
      contentClassName={cn(
        "grid auto-rows-[minmax(240px,auto)] gap-4 md:gap-6 md:grid-cols-6 lg:grid-cols-12 pb-8",
        previewMode === "tablet" && "max-w-4xl mx-auto",
        previewMode === "mobile" && "max-w-md mx-auto",
        isEditMode && "relative"
      )}
    >
      <IndexContent 
        previewMode={previewMode} 
        setPreviewMode={setPreviewMode}
        isEditMode={isEditMode}
        setIsEditMode={setIsEditMode}
      />
    </DashboardLayout>
  );
};

export default Index;
