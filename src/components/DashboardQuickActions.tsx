import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { useWizardTemplates } from "@/features/custom-wizards";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const getIcon = (iconName: string) => {
  const IconComponent = (Icons as any)[iconName];
  return IconComponent ? <IconComponent className="h-4 w-4" /> : <Icons.FileText className="h-4 w-4" />;
};

const buildHref = (params: Record<string, any>): string => {
  const queryString = new URLSearchParams(
    Object.entries(params).reduce((acc, [key, value]) => {
      acc[key] = typeof value === 'string' ? value : JSON.stringify(value);
      return acc;
    }, {} as Record<string, string>)
  ).toString();
  return `/reports/build?${queryString}`;
};

interface DashboardQuickActionsProps {
  className?: string;
  maxFeatured?: number;
  maxQuickStart?: number;
}

export function DashboardQuickActions({
  className,
  maxFeatured,
  maxQuickStart,
}: DashboardQuickActionsProps) {
  // Get featured wizards sorted by featured_order
  const { data: featuredWizards, isLoading: loadingFeatured } = useWizardTemplates({
    featured_only: true,
    sort_by: 'featured'
  });
  
  // Get popular wizards sorted by usage
  const { data: popularWizards, isLoading: loadingPopular } = useWizardTemplates({
    sort_by: 'usage'
  });
  
  const { data: profile } = useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) return null;

      const { data } = await supabase
        .from("user_profiles")
        .select("advanced_builder_enabled")
        .eq("user_id", session.user.id)
        .single();

      return data;
    },
  });

  const showAdvancedBuilder = profile?.advanced_builder_enabled === true;

  // Limit displayed wizards based on props
  const displayedFeatured = featuredWizards?.slice(0, maxFeatured) || [];
  const displayedPopular = popularWizards?.slice(0, maxQuickStart) || [];
  
  const isLoading = loadingFeatured || loadingPopular;

  if (isLoading) {
    return (
      <div className={cn("space-y-8", className)}>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("space-y-8", className)}>
      {showAdvancedBuilder && (
        <div>
          <h2 className="text-2xl font-semibold mb-4">Featured: Advanced Report Builder</h2>
          <Card className="border-primary bg-gradient-to-br from-primary/5 to-background">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="text-xl">Advanced Report Builder</CardTitle>
                  <CardDescription className="text-base">
                    Full control over report generation with advanced customisation options
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="ml-4">Premium</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/reports/build">
                <Button className="w-full sm:w-auto" size="lg">
                  <Icons.FileText className="mr-2 h-5 w-5" />
                  Launch Advanced Builder
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      )}

      {displayedFeatured.length > 0 && (
        <div>
          <h2 className="text-2xl font-semibold mb-6">Featured Wizards</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {displayedFeatured.map((wizard) => {
              const content = (
                <Card className="h-full transition-shadow hover:shadow-md cursor-pointer border-primary/20">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2.5 bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex-shrink-0">
                        {getIcon(wizard.icon_name)}
                      </div>
                      <Badge variant="secondary" className="text-xs">Featured</Badge>
                    </div>
                    <CardTitle className="text-lg mb-2">{wizard.name}</CardTitle>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {wizard.wizard_type}
                      </Badge>
                      {wizard.usage_count > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {wizard.usage_count} uses
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="line-clamp-3">{wizard.description}</CardDescription>
                  </CardContent>
                </Card>
              );

              return (
                <Link key={wizard.id} to={`/reports/build?wizardSlug=${wizard.slug}`}>
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {displayedPopular.length > 0 && (
        <div>
          <h2 className="text-2xl font-semibold mb-6">Quick Start Wizards</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {displayedPopular.map((wizard) => {
              const content = (
                <Card className="h-full transition-shadow hover:shadow-md cursor-pointer">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2.5 bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex-shrink-0">
                        {getIcon(wizard.icon_name)}
                      </div>
                    </div>
                    <CardTitle className="text-lg mb-2">{wizard.name}</CardTitle>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        {wizard.wizard_type}
                      </Badge>
                      {wizard.usage_count > 0 && (
                        <Badge variant="secondary" className="text-xs">
                          {wizard.usage_count} uses
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="line-clamp-3">{wizard.description}</CardDescription>
                  </CardContent>
                </Card>
              );

              return (
                <Link key={wizard.id} to={`/reports/build?wizardSlug=${wizard.slug}`}>
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
