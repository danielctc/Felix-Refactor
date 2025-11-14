import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, Filter, Sparkles, Zap, Heart, Clock } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { useWizardTemplates, useWizardFavorites, useRecentWizards } from "@/features/custom-wizards";
import { cn } from "@/lib/utils";

export default function ReportTemplates() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(
    searchParams.get("category") || "all"
  );
  const { data: wizards = [], isLoading } = useWizardTemplates();
  const { favorites, isLoading: favoritesLoading } = useWizardFavorites();
  const { data: recentWizards = [], isLoading: recentLoading } = useRecentWizards(10);

  // Convert wizards to template format for display
  const templates = useMemo(() => {
    return wizards.map(wizard => ({
      id: wizard.id,
      title: wizard.name,
      description: wizard.description || '',
      type: 'custom-wizard' as const,
      reportType: wizard.wizard_type,
      iconName: wizard.icon_name || 'Wand2',
      tags: wizard.tags || [wizard.wizard_type, wizard.practice_area, wizard.technology].filter(Boolean) as string[],
      isFeatured: wizard.is_featured || false,
      isComingSoon: false,
      wizardId: wizard.id,
      params: null,
      usageCount: wizard.usage_count || 0,
    }));
  }, [wizards]);

  const categories = [
    { id: "all", label: "All Wizards", count: templates.length },
    { id: "comparison", label: "Comparison", count: templates.filter(t => t.reportType === 'comparison').length },
    { id: "vendor", label: "Vendor", count: templates.filter(t => t.reportType === 'vendor').length },
    { id: "technology", label: "Technology", count: templates.filter(t => t.reportType === 'technology').length },
    { id: "practice", label: "Practice", count: templates.filter(t => t.reportType === 'practice').length },
    { id: "custom", label: "Custom", count: templates.filter(t => t.reportType === 'custom').length },
  ];

  const filteredTemplates = useMemo(() => {
    let filtered = templates;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // Apply category filter by report type
    if (activeCategory !== "all") {
      filtered = filtered.filter((t) => t.reportType === activeCategory);
    }

    // Sort: featured first, then by usage
    return filtered.sort((a, b) => {
      if (a.isFeatured && !b.isFeatured) return -1;
      if (!a.isFeatured && b.isFeatured) return 1;
      return (b.usageCount || 0) - (a.usageCount || 0);
    });
  }, [templates, searchQuery, activeCategory]);

  const featuredTemplates = useMemo(
    () => templates.filter((t) => t.isFeatured && !t.isComingSoon).slice(0, 3),
    [templates]
  );

  const handleTemplateClick = (template: typeof templates[0]) => {
    if (template.isComingSoon) return;
    const wizard = wizards.find(w => w.id === template.wizardId);
    if (wizard?.slug) {
      navigate(`/reports/new?wizardSlug=${wizard.slug}`);
    }
  };

  // Render helper for template grids
  const renderTemplateGrid = (templatesList: typeof templates) => {
    if (isLoading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      );
    }

    if (templatesList.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <Filter className="h-16 w-16 text-muted-foreground/50 mb-4" />
          <h3 className="text-xl font-semibold mb-2">No wizards found</h3>
          <p className="text-muted-foreground max-w-md">
            {searchQuery
              ? "Try adjusting your search query or category"
              : "No wizards available in this category yet"}
          </p>
        </div>
      );
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {templatesList.map((template) => (
          <ReportTemplateCard
            key={template.id}
            title={template.title}
            description={template.description}
            type={template.type}
            reportType={template.reportType}
            iconName={template.iconName}
            tags={template.tags}
            isFeatured={template.isFeatured}
            isComingSoon={template.isComingSoon}
            onClick={() => handleTemplateClick(template)}
            template={wizards.find(w => w.id === template.wizardId)}
          />
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Wizards"
        description="Choose a wizard to generate your custom report"
        breadcrumbs={[
          { label: "Dashboard", href: "/home" },
          { label: "Templates" },
        ]}
      >
      <div className="container mx-auto space-y-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-8 md:p-12">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-block rounded-full p-[1px]" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
              <div className="rounded-full bg-background px-3 py-1">
                <span className="text-xs font-medium text-foreground">Report Wizards</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              Choose Your Wizard
            </h1>
            <p className="text-xl text-muted-foreground">
              Launch pre-configured report wizards with expert prompts to generate comprehensive reports quickly.
            </p>
          </div>
          
          {/* Pattern background */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--primary))_1px,transparent_0)] [background-size:24px_24px]" />
        </div>

        {/* Search and Filters */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search templates by name, description, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-base"
            />
          </div>

          <Tabs value={activeCategory} onValueChange={setActiveCategory}>
            <TabsList>
              <TabsTrigger value="all"><Sparkles className="h-4 w-4 mr-2" />All</TabsTrigger>
              <TabsTrigger value="favorites"><Heart className="h-4 w-4 mr-2" />Favorites</TabsTrigger>
              <TabsTrigger value="recent"><Clock className="h-4 w-4 mr-2" />Recent</TabsTrigger>
            </TabsList>

            <TabsContent value="all">{renderTemplateGrid(filteredTemplates)}</TabsContent>
            <TabsContent value="favorites">
              {favoritesLoading ? <Skeleton className="h-64" /> : favorites.length === 0 ? (
                <Card><CardHeader><CardTitle>No Favorites Yet</CardTitle></CardHeader></Card>
              ) : renderTemplateGrid(favorites.map(w => ({
                id: w.id, title: w.name, description: w.description || '', type: 'custom-wizard' as const,
                reportType: w.wizard_type, iconName: w.icon_name || 'Wand2', tags: w.tags || [],
                isFeatured: w.is_featured || false, isComingSoon: false, wizardId: w.id, params: null, usageCount: 0
              })))}
            </TabsContent>
            <TabsContent value="recent">
              {recentLoading ? <Skeleton className="h-64" /> : recentWizards.length === 0 ? (
                <Card><CardHeader><CardTitle>No Recent Wizards</CardTitle></CardHeader></Card>
              ) : renderTemplateGrid(recentWizards.map(w => ({
                id: w.id, title: w.name, description: w.description || '', type: 'custom-wizard' as const,
                reportType: w.wizard_type, iconName: w.icon_name || 'Wand2', tags: w.tags || [],
                isFeatured: w.is_featured || false, isComingSoon: false, wizardId: w.id, params: null, usageCount: 0
              })))}
            </TabsContent>
          </Tabs>
        </div>

        {/* Start from Scratch CTA */}
        <section className="rounded-2xl border-2 border-dashed border-muted-foreground/25 p-8 text-center space-y-4 bg-muted/20">
          <h3 className="text-xl font-semibold">Don't see what you need?</h3>
          <p className="text-muted-foreground">
            Start from scratch with a blank report or contact support to create a custom wizard.
          </p>
          <div className="flex gap-4 justify-center">
            <Button variant="outline" onClick={() => navigate("/reports/new")}>
              Start Blank Report
            </Button>
            <Button variant="ghost" asChild>
              <a href="mailto:success@comparethecloud.net">Request Custom Wizard</a>
            </Button>
          </div>
        </section>
      </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
