import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, Filter, Sparkles, Zap } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportTemplateCard } from "@/components/ReportTemplateCard";
import { useTemplateGallery, TemplateItem } from "@/features/report-wizard/hooks/useTemplateGallery";
import { cn } from "@/lib/utils";

export default function ReportTemplates() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>(
    searchParams.get("category") || "all"
  );
  const { data: templates = [], isLoading } = useTemplateGallery();

  const categories = [
    { id: "all", label: "All Templates", count: templates.length },
    { id: "featured", label: "Featured", count: templates.filter(t => t.isFeatured).length },
    { id: "quick-start", label: "Quick Start", count: templates.filter(t => t.type === 'quick-start').length },
    { id: "custom-wizard", label: "Custom Wizards", count: templates.filter(t => t.type === 'custom-wizard').length },
    { id: "comparison", label: "Comparison", count: templates.filter(t => t.reportType === 'comparison').length },
    { id: "vendor", label: "Vendor", count: templates.filter(t => t.reportType === 'vendor').length },
    { id: "technology", label: "Technology", count: templates.filter(t => t.reportType === 'technology').length },
    { id: "practice", label: "Practice", count: templates.filter(t => t.reportType === 'practice').length },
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

    // Apply category filter
    if (activeCategory !== "all") {
      if (activeCategory === "featured") {
        filtered = filtered.filter((t) => t.isFeatured);
      } else if (activeCategory === "quick-start" || activeCategory === "custom-wizard") {
        filtered = filtered.filter((t) => t.type === activeCategory);
      } else {
        filtered = filtered.filter((t) => t.reportType === activeCategory);
      }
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

  const handleTemplateClick = (template: TemplateItem) => {
    if (template.isComingSoon) return;

    if (template.wizardId) {
      navigate(`/reports/new?wizardId=${template.wizardId}`);
    } else if (template.type === 'quick-start' && template.params) {
      const params = new URLSearchParams(
        Object.entries(template.params).reduce((acc, [key, value]) => {
          acc[key] = typeof value === 'string' ? value : JSON.stringify(value);
          return acc;
        }, {} as Record<string, string>)
      );
      navigate(`/reports/build?${params.toString()}`);
    } else if (template.reportType) {
      navigate(`/reports/new?type=${template.reportType}`);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8 space-y-8">
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-primary/10 via-background to-secondary/10 p-8 md:p-12">
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              <Badge variant="secondary">Report Templates</Badge>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
              Choose Your Starting Point
            </h1>
            <p className="text-xl text-muted-foreground">
              Launch pre-configured report templates with expert prompts, or start from scratch with custom wizards.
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

          <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full">
            <TabsList className="w-full justify-start overflow-x-auto flex-wrap h-auto gap-2 bg-transparent p-0">
              {categories.map((category) => (
                <TabsTrigger
                  key={category.id}
                  value={category.id}
                  className={cn(
                    "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground",
                    "rounded-full px-4 py-2"
                  )}
                >
                  {category.label}
                  {category.count > 0 && (
                    <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                      {category.count}
                    </Badge>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Featured Templates Section */}
        {activeCategory === "all" && featuredTemplates.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              <h2 className="text-2xl font-bold">Featured Templates</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-64 rounded-xl" />
                ))
              ) : (
                featuredTemplates.map((template) => (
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
                  />
                ))
              )}
            </div>
          </section>
        )}

        {/* All Templates Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold">
              {activeCategory === "all" ? "All Templates" : categories.find(c => c.id === activeCategory)?.label}
            </h2>
            <p className="text-sm text-muted-foreground">
              {filteredTemplates.length} {filteredTemplates.length === 1 ? "template" : "templates"}
            </p>
          </div>

          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 9 }).map((_, i) => (
                <Skeleton key={i} className="h-64 rounded-xl" />
              ))}
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <Filter className="h-16 w-16 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No templates found</h3>
              <p className="text-muted-foreground max-w-md">
                {searchQuery
                  ? "Try adjusting your search query or filters"
                  : "No templates available in this category yet"}
              </p>
              {(searchQuery || activeCategory !== "all") && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((template) => (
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
                />
              ))}
            </div>
          )}
        </section>

        {/* Start from Scratch CTA */}
        <section className="rounded-2xl border-2 border-dashed border-muted-foreground/25 p-8 text-center space-y-4 bg-muted/20">
          <h3 className="text-xl font-semibold">Don't see what you need?</h3>
          <p className="text-muted-foreground">
            Start from scratch with a blank report or contact support to create a custom template.
          </p>
          <div className="flex gap-4 justify-center">
            <Button variant="outline" onClick={() => navigate("/reports/new")}>
              Start Blank Report
            </Button>
            <Button variant="ghost" asChild>
              <a href="mailto:success@comparethecloud.net">Request Custom Template</a>
            </Button>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
