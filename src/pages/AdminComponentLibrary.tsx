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
            <div className="space-y-2">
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
