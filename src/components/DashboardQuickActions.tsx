import { Link, createSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, Building2, Cpu, GitCompare, Workflow, Sparkles } from "lucide-react";

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useDashboardAuth } from "./DashboardLayout";

type QuickAction = {
  title: string;
  description: string;
  typeLabel: string;
  icon: LucideIcon;
  params: Record<string, string>;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    title: "Comparison build",
    description:
      "Stack two providers across capability, cost, security, integration, and operability without rebuilding the framework.",
    typeLabel: "Comparison",
    icon: GitCompare,
    params: {
      prefill: "comparison",
      type: "comparison",
      name: "Cloud platform comparison",
      focus: "Compare two providers across capability, cost, security, integration, and operability.",
      entities: "Vendor A, Vendor B",
      mode: "light",
      region: "UK",
      lookback: "90",
    },
  },
  {
    title: "Vendor deep dive",
    description:
      "Capture positioning, proof, blockers, and pilot guidance for a single supplier before it hits your sales desk.",
    typeLabel: "Vendor",
    icon: Building2,
    params: {
      prefill: "vendor",
      type: "vendor",
      name: "Vendor briefing",
      focus: "Summarise commercial positioning, proof points, and go-to-market blockers.",
      mode: "rich",
      region: "UK",
      lookback: "120",
    },
  },
  {
    title: "Technology spotlight",
    description:
      "Map adoption signals, recommended next moves, and demand drivers for an emerging capability.",
    typeLabel: "Technology",
    icon: Cpu,
    params: {
      prefill: "technology",
      type: "technology",
      name: "Technology spotlight",
      focus: "Explain adoption signals, recommended next moves, and demand drivers.",
      mode: "rich",
      region: "UK",
      lookback: "120",
    },
  },
  {
    title: "Practice playbook",
    description:
      "Document the motions, enablement, and automation opportunities for a service practice.",
    typeLabel: "Practice",
    icon: Workflow,
    params: {
      prefill: "practice",
      type: "practice",
      name: "Practice playbook",
      focus: "Capture go-to-market motions, enablement, and automation opportunities.",
      mode: "light",
      region: "UK",
      lookback: "180",
    },
  },
];

const buildHref = (params: Record<string, string>) =>
  `/reports/build?${createSearchParams(params).toString()}`;

export const DashboardQuickActions = () => {
  const { session } = useDashboardAuth();
  
  const { data: userProfile } = useQuery({
    queryKey: ["user-profile", session?.user?.id],
    queryFn: async () => {
      if (!session?.user?.id) return null;
      const { data, error } = await supabase
        .from("user_profiles")
        .select("advanced_builder_enabled")
        .eq("user_id", session.user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: Boolean(session?.user?.id),
  });

  const hasAdvancedAccess = userProfile?.advanced_builder_enabled ?? false;

  return (
    <section className="space-y-6">
      {/* Featured: Advanced Report Builder - Only show if user has access */}
      {hasAdvancedAccess && (
        <Card className="border-2 border-primary bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              <Badge className="bg-primary text-primary-foreground">New</Badge>
            </div>
            <CardTitle className="text-2xl">Advanced Report Builder</CardTitle>
            <CardDescription className="text-base">
              Full customization control: Choose fonts, chart styles, layouts, component visibility, 
              and push detail levels to maximum (10,000+ words, 20+ charts). Perfect for comprehensive 
              analysis when you need every insight.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
          <CardFooter className="flex gap-3">
            <Button asChild size="lg" className="gap-2">
              <Link to="/reports/build">
                <Sparkles className="h-4 w-4" />
                Launch Advanced Builder
              </Link>
            </Button>
          </CardFooter>
        </Card>
      )}

    {/* Quick Actions */}
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Quick Start Templates</h2>
        <p className="text-sm text-muted-foreground">
          Each template opens the builder with optimized defaults for specific report types
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {QUICK_ACTIONS.map((action) => {
          const href = buildHref(action.params);
          return (
            <Card
              key={action.title}
              className="flex h-full flex-col justify-between border-border/60 bg-card/60 transition hover:border-primary/60 hover:shadow-md"
            >
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className="bg-primary/10 text-primary">
                    {action.typeLabel}
                  </Badge>
                  <action.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">{action.title}</CardTitle>
                <CardDescription>{action.description}</CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <Button asChild variant="secondary" className="group w-full justify-between">
                  <Link to={href}>
                    <span>Prefill builder</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  </section>
  );
};
