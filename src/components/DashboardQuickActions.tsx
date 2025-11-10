import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import * as Icons from "lucide-react";
import { useQuickStartTemplates } from "@/features/admin/quick-start-templates";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const getIcon = (iconName: string) => {
  const IconComponent = (Icons as any)[iconName];
  return IconComponent ? <IconComponent className="h-6 w-6" /> : <Icons.FileText className="h-6 w-6" />;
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
  const { data: templates, isLoading } = useQuickStartTemplates();
  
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

  const featuredSource = templates?.filter(t => t.is_featured) || [];
  const regularSource = templates?.filter(t => !t.is_featured) || [];

  const featuredTemplates = typeof maxFeatured === "number" ? featuredSource.slice(0, maxFeatured) : featuredSource;
  const regularTemplates = typeof maxQuickStart === "number" ? regularSource.slice(0, maxQuickStart) : regularSource;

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

      {featuredTemplates.length > 0 && (
        <div>
          <h2 className="text-2xl font-semibold mb-4">Featured Templates</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {featuredTemplates.map((template) => {
              const content = (
                <Card className={`h-full transition-shadow ${template.coming_soon ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-md cursor-pointer'}`}>
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        {getIcon(template.icon_name)}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg">{template.title}</CardTitle>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {template.type_label}
                          </Badge>
                          {template.coming_soon && (
                            <Badge variant="outline" className="text-xs">
                              Coming Soon
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{template.description}</CardDescription>
                  </CardContent>
                </Card>
              );

              return template.coming_soon ? (
                <div key={template.id}>{content}</div>
              ) : (
                <Link key={template.id} to={buildHref(template.params as Record<string, any>)}>
                  {content}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {regularTemplates.length > 0 && (
        <div>
          <h2 className="text-2xl font-semibold mb-4">Quick Start Templates</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {regularTemplates.map((template) => {
              const content = (
                <Card className={`h-full transition-shadow ${template.coming_soon ? 'opacity-60 cursor-not-allowed' : 'hover:shadow-md cursor-pointer'}`}>
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        {getIcon(template.icon_name)}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg">{template.title}</CardTitle>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {template.type_label}
                          </Badge>
                          {template.coming_soon && (
                            <Badge variant="outline" className="text-xs">
                              Coming Soon
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{template.description}</CardDescription>
                  </CardContent>
                </Card>
              );

              return template.coming_soon ? (
                <div key={template.id}>{content}</div>
              ) : (
                <Link key={template.id} to={buildHref(template.params as Record<string, any>)}>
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
