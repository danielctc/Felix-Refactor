import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Download, Copy, Search, Star } from "lucide-react";
import { toast } from "sonner";

export default function AdminWizardMarketplace() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: wizards, isLoading } = useQuery({
    queryKey: ["wizardMarketplace"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("wizard_marketplace")
        .select(`
          *,
          wizard:custom_wizards(*)
        `)
        .order("is_featured", { ascending: false })
        .order("downloads", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const cloneWizardMutation = useMutation({
    mutationFn: async (wizardId: string) => {
      const { data: originalWizard, error: fetchError } = await supabase
        .from("custom_wizards")
        .select("*")
        .eq("id", wizardId)
        .single();
      
      if (fetchError) throw fetchError;

      const { data: userData } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("custom_wizards")
        .insert({
          ...originalWizard,
          id: undefined,
          name: `${originalWizard.name} (Copy)`,
          slug: `${originalWizard.slug}-copy-${Date.now()}`,
          created_by: userData.user?.id,
          is_published: false,
        })
        .select()
        .single();

      if (error) throw error;

      // Increment download count in marketplace
      const { data: marketplaceEntry } = await supabase
        .from("wizard_marketplace")
        .select("downloads")
        .eq("wizard_id", wizardId)
        .single();

      if (marketplaceEntry) {
        await supabase
          .from("wizard_marketplace")
          .update({ downloads: (marketplaceEntry.downloads || 0) + 1 })
          .eq("wizard_id", wizardId);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wizardMarketplace"] });
      queryClient.invalidateQueries({ queryKey: ["customWizards"] });
      toast.success("Wizard cloned successfully");
    },
  });

  const filteredWizards = wizards?.filter((item: any) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      item.wizard.name.toLowerCase().includes(searchLower) ||
      item.wizard.description?.toLowerCase().includes(searchLower) ||
      item.category?.toLowerCase().includes(searchLower) ||
      item.tags?.some((tag: string) => tag.toLowerCase().includes(searchLower))
    );
  });

  return (
    <DashboardLayout>
      <DashboardPage
        title="Wizard Marketplace"
        description="Browse and clone community wizards"
      >
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search wizards..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredWizards?.map((item: any) => (
              <Card key={item.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{item.wizard.name}</CardTitle>
                      <CardDescription className="line-clamp-2">
                        {item.wizard.description}
                      </CardDescription>
                    </div>
                    {item.is_featured && (
                      <Badge variant="default">Featured</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Download className="w-4 h-4" />
                        {item.downloads}
                      </div>
                      {item.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          {item.rating.toFixed(1)}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline">{item.wizard.wizard_type}</Badge>
                      {item.category && (
                        <Badge variant="secondary">{item.category}</Badge>
                      )}
                      {item.wizard.technology && (
                        <Badge variant="secondary">{item.wizard.technology}</Badge>
                      )}
                      {item.is_verified && (
                        <Badge variant="default">Verified</Badge>
                      )}
                    </div>

                    {item.tags && item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.tags.slice(0, 3).map((tag: string) => (
                          <span key={tag} className="text-xs text-muted-foreground">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <Button
                      onClick={() => cloneWizardMutation.mutate(item.wizard.id)}
                      disabled={cloneWizardMutation.isPending}
                      className="w-full"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Clone to My Wizards
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </DashboardPage>
    </DashboardLayout>
  );
}
