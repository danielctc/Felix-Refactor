import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useMemo } from "react";
import { TechFitMap } from "@/components/report-studio/TechFitMap";
import { SignalCurve } from "@/components/report-studio/SignalCurve";
import { CapabilityLadder } from "@/components/report-studio/CapabilityLadder";
import { ValueMap } from "@/components/report-studio/ValueMap";
import { FeaturePriorityGrid } from "@/components/report-studio/FeaturePriorityGrid";
import { SignalHorizon } from "@/components/report-studio/SignalHorizon";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer } from "recharts";

export default function AdminComponentLibrary() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");

  const { data: components, isLoading } = useQuery({
    queryKey: ["componentLibrary"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("component_library")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const componentTypes = useMemo(() => {
    if (!components) return [];
    const types = new Set(components.map(c => c.component_type));
    return Array.from(types).sort();
  }, [components]);

  const filteredComponents = useMemo(() => {
    if (!components) return [];
    return components.filter(component => {
      const matchesSearch = 
        component.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        component.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === "all" || component.component_type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [components, searchQuery, selectedType]);

  // Categorize components
  const basicComponents = filteredComponents.filter(c => 
    ['chart', 'text', 'card', 'table', 'image', 'metric', 'divider', 'container'].includes(c.component_type)
  );
  const specializedComponents = filteredComponents.filter(c => 
    !['chart', 'text', 'card', 'table', 'image', 'metric', 'divider', 'container'].includes(c.component_type)
  );

  const ComponentPreview = ({ component }: { component: any }) => {
    if (!component.preview_data) {
      return (
        <div className="h-32 bg-muted rounded flex items-center justify-center text-muted-foreground text-sm">
          No preview available
        </div>
      );
    }

    const { preview_data } = component;

    switch (component.component_type) {
      case 'techfit-map':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <TechFitMap 
              data={preview_data.data} 
              xLabel={preview_data.xLabel}
              yLabel={preview_data.yLabel}
            />
          </div>
        );
      case 'signal-curve':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <SignalCurve 
              data={preview_data.data}
              theme={preview_data.theme}
            />
          </div>
        );
      case 'capability-ladder':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <CapabilityLadder data={preview_data.data} />
          </div>
        );
      case 'value-map':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <ValueMap data={preview_data.data} />
          </div>
        );
      case 'feature-priority-grid':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <FeaturePriorityGrid data={preview_data.data} />
          </div>
        );
      case 'signal-horizon':
        return (
          <div className="h-32 scale-75 origin-top-left">
            <SignalHorizon data={preview_data.data} />
          </div>
        );
      case 'chart':
        return (
          <div className="h-32 bg-muted rounded flex items-center justify-center">
            <ResponsiveContainer width="90%" height="90%">
              <BarChart data={[{ name: 'A', value: 40 }, { name: 'B', value: 60 }, { name: 'C', value: 80 }]}>
                <XAxis dataKey="name" />
                <YAxis />
                <Bar dataKey="value" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        );
      case 'text':
        return (
          <div className="h-32 bg-muted rounded p-4 flex items-center justify-center">
            <p className="text-sm text-foreground">Sample text content</p>
          </div>
        );
      case 'card':
        return (
          <div className="h-32 bg-card border rounded-lg p-4 flex flex-col">
            <h3 className="font-semibold text-sm mb-2">Card Title</h3>
            <p className="text-xs text-muted-foreground">Card content area</p>
          </div>
        );
      case 'metric':
        return (
          <div className="h-32 bg-muted rounded p-4 flex flex-col items-center justify-center">
            <div className="text-3xl font-bold text-primary">42</div>
            <div className="text-sm text-muted-foreground mt-2">Metric Value</div>
          </div>
        );
      default:
        return (
          <div className="h-32 bg-muted rounded flex items-center justify-center text-muted-foreground text-sm">
            {component.component_type}
          </div>
        );
    }
  };

  const ComponentGrid = ({ items }: { items: typeof components }) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items?.map((component) => (
        <Card key={component.id}>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">{component.name}</CardTitle>
              <Badge variant="secondary">{component.component_type}</Badge>
            </div>
            <CardDescription>{component.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <span className="text-sm font-medium mb-2 block">Preview:</span>
                <ComponentPreview component={component} />
              </div>
              <div className="text-sm">
                <span className="font-medium">Schema:</span>
                <pre className="mt-1 p-2 bg-muted rounded text-xs overflow-auto max-h-24">
                  {JSON.stringify(component.schema, null, 2)}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  return (
    <DashboardLayout>
      <DashboardPage
        title="Component Library"
        description="Reusable report components available for custom wizards"
      >
        <div className="space-y-6">
          <div className="flex gap-4">
            <Input
              placeholder="Search components..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-md"
            />
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 border rounded-md"
            >
              <option value="all">All Types</option>
              {componentTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : (
            <Tabs defaultValue="all" className="w-full">
              <TabsList>
                <TabsTrigger value="all">All ({filteredComponents.length})</TabsTrigger>
                <TabsTrigger value="basic">Basic ({basicComponents.length})</TabsTrigger>
                <TabsTrigger value="specialized">Specialized ({specializedComponents.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="mt-6">
                {filteredComponents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No components found</p>
                ) : (
                  <ComponentGrid items={filteredComponents} />
                )}
              </TabsContent>
              
              <TabsContent value="basic" className="mt-6">
                {basicComponents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No basic components found</p>
                ) : (
                  <ComponentGrid items={basicComponents} />
                )}
              </TabsContent>
              
              <TabsContent value="specialized" className="mt-6">
                {specializedComponents.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No specialized components found</p>
                ) : (
                  <ComponentGrid items={specializedComponents} />
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
