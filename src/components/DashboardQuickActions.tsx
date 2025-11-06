import { Link, createSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, Building2, Cpu, GitCompare, Workflow, Sparkles, Shield, DollarSign, Zap } from "lucide-react";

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
  // Featured Packs
  {
    title: "DevOps Maturity Assessment",
    description: "Evaluate CI/CD pipeline maturity, automation gaps, and transformation roadmap with measurable outcomes",
    typeLabel: "Practice • Featured",
    icon: Workflow,
    params: {
      type: "practice",
      reportName: "DevOps Maturity & Transformation Strategy",
      practiceArea: "devops",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "speed,quality,automation",
      implementationTimeline: "short_term",
      detailLevel: "2800",
      chartDensity: "14",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Focus on CI/CD pipeline optimization, deployment frequency, mean time to recovery, and automation opportunities"
    },
  },
  {
    title: "Agile Transformation Playbook",
    description: "Document sprint velocity, team enablement, and adoption barriers with actionable change management steps",
    typeLabel: "Practice • Featured",
    icon: Workflow,
    params: {
      type: "practice",
      reportName: "Agile & Scrum Adoption Strategy",
      practiceArea: "agile",
      maturityLevel: "exploring",
      organizationSize: "mid_market",
      primaryChallenges: "culture,adoption,tooling",
      implementationTimeline: "medium_term",
      detailLevel: "2600",
      chartDensity: "12",
      theme: "professional",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Include sprint metrics, team capacity planning, backlog management best practices, and stakeholder communication strategies"
    },
  },
  
  // Specialized Packs
  {
    title: "SaaS Security Platform Comparison",
    description: "Compare identity & access management solutions across SSO, MFA, compliance, and user experience",
    typeLabel: "Comparison",
    icon: Shield,
    params: {
      type: "comparison",
      reportName: "Identity & Access Management Platform Comparison",
      entities: "Okta,Auth0,Azure AD",
      dimensions: "security,compliance,user_experience,pricing,integration",
      industry: "Technology",
      teamSize: "medium",
      detailLevel: "balanced",
      chartDensity: "14",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Focus on SAML/OIDC support, MFA options, API flexibility, audit logging, and SOC2/ISO27001 compliance"
    },
  },
  {
    title: "Cloud Cost Optimization",
    description: "Analyze AWS/Azure/GCP spend patterns, identify waste, and prioritize cost-saving opportunities",
    typeLabel: "Vendor",
    icon: DollarSign,
    params: {
      type: "vendor",
      reportName: "Multi-Cloud Cost Optimization Strategy",
      vendorName: "AWS",
      evaluationPurpose: "cost_optimization",
      focusAreas: "pricing_roi,technical_capabilities,support_services",
      dealStage: "existing_customer",
      detailLevel: "3000",
      chartDensity: "16",
      theme: "vibrant",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Include reserved instance recommendations, right-sizing opportunities, unused resources, and multi-cloud arbitrage strategies across AWS, Azure, and GCP"
    },
  },
  {
    title: "API Management Platform",
    description: "Evaluate API gateway solutions for rate limiting, analytics, developer experience, and monetization",
    typeLabel: "Technology",
    icon: Zap,
    params: {
      type: "technology",
      reportName: "API Management & Gateway Evaluation",
      technology: "Kong",
      category: "integration_middleware",
      deployment: "hybrid",
      compliance: "soc2,gdpr",
      detailLevel: "2700",
      chartDensity: "13",
      theme: "default",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Focus on rate limiting, request transformation, analytics, developer portal, monetization, and microservices patterns for Kong, Apigee, and AWS API Gateway"
    },
  },
  {
    title: "Incident Management Excellence",
    description: "Build runbooks, on-call rotations, and post-mortem culture to reduce MTTR and improve reliability",
    typeLabel: "Practice",
    icon: Workflow,
    params: {
      type: "practice",
      reportName: "SRE & Incident Management Framework",
      practiceArea: "incident_management",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "response_time,communication,prevention",
      implementationTimeline: "short_term",
      detailLevel: "2500",
      chartDensity: "11",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include alerting strategy, escalation policies, post-mortem templates, SLO/SLI definitions, and blameless culture guidelines"
    },
  },
  
  // Generic Templates (Updated)
  {
    title: "Cloud Platform Comparison",
    description: "Compare any two vendors across 5+ dimensions with balanced analysis",
    typeLabel: "Comparison",
    icon: GitCompare,
    params: {
      type: "comparison",
      reportName: "Cloud Platform Comparison",
      entities: "",
      dimensions: "features,pricing,security,performance,support",
      industry: "Technology",
      teamSize: "medium",
      detailLevel: "balanced",
      chartDensity: "12",
      theme: "default",
      audience: "business",
      themeMode: "dark"
    },
  },
  {
    title: "Vendor Evaluation Report",
    description: "Capture positioning, proof points, blockers, and pilot guidance for any supplier",
    typeLabel: "Vendor",
    icon: Building2,
    params: {
      type: "vendor",
      reportName: "Vendor Evaluation Report",
      vendorName: "",
      evaluationPurpose: "new_purchase",
      focusAreas: "product_capabilities,market_position,pricing_roi",
      dealStage: "evaluation",
      detailLevel: "2500",
      chartDensity: "10",
      theme: "professional",
      audience: "business",
      themeMode: "dark"
    },
  },
  {
    title: "Technology Analysis",
    description: "Map adoption signals, recommended next moves, and demand drivers for any technology",
    typeLabel: "Technology",
    icon: Cpu,
    params: {
      type: "technology",
      reportName: "Technology Analysis Report",
      technology: "",
      category: "cloud_infrastructure",
      deployment: "saas",
      compliance: "gdpr,soc2",
      detailLevel: "2500",
      chartDensity: "12",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark"
    },
  },
  {
    title: "Practice Implementation Guide",
    description: "Document motions, enablement, and automation opportunities for any service practice",
    typeLabel: "Practice",
    icon: Workflow,
    params: {
      type: "practice",
      reportName: "Practice Implementation Guide",
      practiceArea: "devops",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "scalability,speed,quality",
      implementationTimeline: "short_term",
      detailLevel: "2500",
      chartDensity: "10",
      theme: "default",
      audience: "business",
      themeMode: "dark"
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
          Featured packs for common scenarios, plus flexible templates for custom reports
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {QUICK_ACTIONS.map((action) => {
          const href = buildHref(action.params);
          return (
            <Card
              key={action.title}
              className={`flex h-full flex-col justify-between border-border/60 bg-card/60 transition hover:border-primary/60 hover:shadow-md ${
                action.typeLabel.includes("Featured") ? "border-2 border-primary/40" : ""
              }`}
            >
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="secondary" className={action.typeLabel.includes("Featured") ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"}>
                    {action.typeLabel}
                  </Badge>
                  <action.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">{action.title}</CardTitle>
                <CardDescription className="line-clamp-3">{action.description}</CardDescription>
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
