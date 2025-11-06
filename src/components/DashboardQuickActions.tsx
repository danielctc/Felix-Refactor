import { Link, createSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { 
  ArrowUpRight, Building2, Cpu, GitCompare, Workflow, Sparkles, Shield, DollarSign, Zap,
  Cloud, CloudCog, RefreshCw, Brain, Lock, ShieldCheck, Server, Database, Network, 
  GitBranch, Activity, BarChart3, Layers, Package, Globe, Radar
} from "lucide-react";

import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useDashboardAuth } from "./DashboardLayout";

type QuickAction = {
  title: string;
  description: string;
  typeLabel: string;
  icon: LucideIcon;
  params: Record<string, string>;
  tooltip: string;
};

const QUICK_ACTIONS: QuickAction[] = [
  // Featured Packs
  {
    title: "DevOps Maturity Assessment",
    description: "Evaluate CI/CD pipeline maturity, automation gaps, and transformation roadmap with measurable outcomes",
    typeLabel: "Practice • Featured",
    icon: Workflow,
    tooltip: "Perfect for teams looking to speed up deployments and reduce errors",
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
    tooltip: "Great for organisations transitioning to Agile ways of working",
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
    tooltip: "Compare security solutions to keep your business and users safe",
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
    tooltip: "Find ways to reduce your cloud bills and avoid unnecessary spending",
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
    tooltip: "Choose the right tools to manage and protect your APIs",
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
    tooltip: "Respond faster when things go wrong and learn from incidents",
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

  // Priority 1: Critical Business Needs
  {
    title: "Cloud to On-Premise Migration",
    description: "Plan hybrid cloud strategy, data residency requirements, and migration path from cloud to on-prem infrastructure",
    typeLabel: "Practice • Priority 1",
    icon: CloudCog,
    tooltip: "Move workloads back to your own servers when needed",
    params: {
      type: "practice",
      reportName: "Cloud to On-Premise & Hybrid Strategy",
      practiceArea: "cloud_migration",
      maturityLevel: "developing",
      organizationSize: "enterprise",
      primaryChallenges: "compliance,cost,control",
      implementationTimeline: "long_term",
      detailLevel: "3000",
      chartDensity: "15",
      theme: "professional",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Focus on data sovereignty, regulatory compliance, TCO comparison, hybrid connectivity patterns, and workload repatriation strategy"
    },
  },
  {
    title: "Legacy App Modernization",
    description: "Transform monolithic applications with microservices, containers, and cloud-native patterns",
    typeLabel: "Practice • Priority 1",
    icon: RefreshCw,
    tooltip: "Update old systems to work better with modern tools and practices",
    params: {
      type: "practice",
      reportName: "Legacy Application Modernization Strategy",
      practiceArea: "application_modernization",
      maturityLevel: "exploring",
      organizationSize: "enterprise",
      primaryChallenges: "technical_debt,risk,timeline",
      implementationTimeline: "long_term",
      detailLevel: "3200",
      chartDensity: "16",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include strangler pattern, refactoring vs rebuild analysis, API-first design, containerisation roadmap, and risk mitigation strategies"
    },
  },
  {
    title: "AI Model Selection Guide",
    description: "Compare LLMs, vision models, and specialized AI for your use case with cost and performance tradeoffs",
    typeLabel: "Technology • Priority 1",
    icon: Brain,
    tooltip: "Choose the right AI model for your project and budget",
    params: {
      type: "technology",
      reportName: "AI & LLM Model Selection Strategy",
      technology: "OpenAI GPT-4",
      category: "ai_ml",
      deployment: "saas",
      compliance: "gdpr,soc2",
      detailLevel: "2800",
      chartDensity: "14",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Compare GPT-4, Claude, Gemini, Llama for accuracy, cost, latency, context windows, and fine-tuning capabilities"
    },
  },
  {
    title: "GDPR & Data Privacy Framework",
    description: "Implement privacy-by-design, data mapping, consent management, and regulatory compliance",
    typeLabel: "Practice • Priority 1",
    icon: Lock,
    tooltip: "Handle customer data properly and stay compliant with regulations",
    params: {
      type: "practice",
      reportName: "Data Privacy & GDPR Compliance Strategy",
      practiceArea: "compliance",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "regulation,documentation,enforcement",
      implementationTimeline: "medium_term",
      detailLevel: "2900",
      chartDensity: "13",
      theme: "professional",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Include data inventory, right to erasure implementation, breach notification procedures, DPO requirements, and cross-border transfer mechanisms"
    },
  },
  {
    title: "Kubernetes Migration Plan",
    description: "Containerise workloads, design K8s architecture, and plan orchestration migration with minimal downtime",
    typeLabel: "Technology • Priority 1",
    icon: Package,
    tooltip: "Move your applications to containers for easier management",
    params: {
      type: "technology",
      reportName: "Kubernetes Migration & Orchestration Strategy",
      technology: "Kubernetes",
      category: "container_orchestration",
      deployment: "hybrid",
      compliance: "soc2",
      detailLevel: "3100",
      chartDensity: "17",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Cover containerisation best practices, helm charts, service mesh integration, autoscaling, StatefulSets, and migration patterns from VMs"
    },
  },

  // Priority 2: Architecture & Operations
  {
    title: "Microservices vs Monolith",
    description: "Evaluate when to decompose monoliths, service boundaries, and distributed system tradeoffs",
    typeLabel: "Practice • Priority 2",
    icon: GitBranch,
    tooltip: "Decide if breaking up your application makes sense for your team",
    params: {
      type: "practice",
      reportName: "Microservices Architecture Decision Framework",
      practiceArea: "software_architecture",
      maturityLevel: "exploring",
      organizationSize: "mid_market",
      primaryChallenges: "complexity,scalability,maintainability",
      implementationTimeline: "medium_term",
      detailLevel: "2700",
      chartDensity: "14",
      theme: "default",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include domain-driven design, service discovery, API contracts, data consistency patterns, and organisational readiness assessment"
    },
  },
  {
    title: "CI/CD Pipeline Optimisation",
    description: "Accelerate deployments with advanced pipeline patterns, testing strategies, and deployment automation",
    typeLabel: "Practice • Priority 2",
    icon: Workflow,
    tooltip: "Deploy code faster and more reliably with better automation",
    params: {
      type: "practice",
      reportName: "CI/CD Pipeline Maturity & Optimisation",
      practiceArea: "devops",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "speed,reliability,automation",
      implementationTimeline: "short_term",
      detailLevel: "2600",
      chartDensity: "15",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Focus on GitOps, trunk-based development, progressive delivery, automated testing pyramid, and deployment frequency metrics"
    },
  },
  {
    title: "Database Migration Strategy",
    description: "Plan zero-downtime migrations, data validation, rollback procedures, and performance testing",
    typeLabel: "Technology • Priority 2",
    icon: Database,
    tooltip: "Move your database safely without interrupting your business",
    params: {
      type: "technology",
      reportName: "Database Migration & Modernization Plan",
      technology: "PostgreSQL",
      category: "database",
      deployment: "hybrid",
      compliance: "soc2,gdpr",
      detailLevel: "2800",
      chartDensity: "13",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include blue-green migration patterns, data replication strategies, schema versioning, performance benchmarking, and cloud-native database options"
    },
  },
  {
    title: "Disaster Recovery Planning",
    description: "Design backup strategies, RTO/RPO objectives, failover procedures, and DR testing protocols",
    typeLabel: "Practice • Priority 2",
    icon: Server,
    tooltip: "Prepare for when things go wrong so your business keeps running",
    params: {
      type: "practice",
      reportName: "Business Continuity & Disaster Recovery Strategy",
      practiceArea: "infrastructure",
      maturityLevel: "developing",
      organizationSize: "enterprise",
      primaryChallenges: "availability,cost,complexity",
      implementationTimeline: "medium_term",
      detailLevel: "2900",
      chartDensity: "12",
      theme: "professional",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Cover RPO/RTO requirements, backup automation, cross-region replication, disaster simulation testing, and cost-benefit analysis"
    },
  },
  {
    title: "Zero Trust Security Model",
    description: "Implement identity-based access, micro-segmentation, and continuous verification architecture",
    typeLabel: "Practice • Priority 2",
    icon: ShieldCheck,
    tooltip: "Modern security approach that verifies everyone and everything",
    params: {
      type: "practice",
      reportName: "Zero Trust Architecture Implementation",
      practiceArea: "security",
      maturityLevel: "exploring",
      organizationSize: "enterprise",
      primaryChallenges: "security,compliance,integration",
      implementationTimeline: "long_term",
      detailLevel: "3000",
      chartDensity: "14",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include identity and access management, network segmentation, device trust, continuous monitoring, and migration from perimeter security"
    },
  },
  {
    title: "FinOps & Cost Management",
    description: "Establish cost allocation, rightsizing automation, reserved capacity planning, and showback/chargeback",
    typeLabel: "Practice • Priority 2",
    icon: DollarSign,
    tooltip: "Track and control cloud spending across your organisation",
    params: {
      type: "practice",
      reportName: "FinOps & Cloud Cost Optimisation Framework",
      practiceArea: "finops",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "visibility,waste,accountability",
      implementationTimeline: "short_term",
      detailLevel: "2700",
      chartDensity: "16",
      theme: "default",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Focus on tagging strategy, cost anomaly detection, savings plans vs reserved instances, spot instance strategies, and unit economics"
    },
  },
  {
    title: "Observability Stack Design",
    description: "Build unified monitoring with logs, metrics, traces, and alerting for distributed systems",
    typeLabel: "Technology • Priority 2",
    icon: Activity,
    tooltip: "See what's happening inside your systems and spot problems early",
    params: {
      type: "technology",
      reportName: "Observability & Monitoring Platform Strategy",
      technology: "Datadog",
      category: "monitoring",
      deployment: "saas",
      compliance: "soc2",
      detailLevel: "2800",
      chartDensity: "15",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Compare Datadog, New Relic, Prometheus/Grafana for APM, distributed tracing, log aggregation, custom metrics, and incident correlation"
    },
  },

  // Priority 3: Advanced & Emerging Technologies
  {
    title: "Data Lake vs Data Warehouse",
    description: "Choose storage architecture for analytics workloads, schema design, and query performance optimisation",
    typeLabel: "Comparison • Priority 3",
    icon: Database,
    tooltip: "Pick the best way to store and analyse your business data",
    params: {
      type: "comparison",
      reportName: "Data Lake vs Data Warehouse Architecture",
      entities: "Snowflake,Databricks,AWS S3+Athena",
      dimensions: "performance,scalability,cost,flexibility,query_capabilities",
      industry: "Technology",
      teamSize: "medium",
      detailLevel: "balanced",
      chartDensity: "13",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include schema-on-read vs schema-on-write, data governance, lakehouse architecture, and real-time analytics capabilities"
    },
  },
  {
    title: "MLOps Platform Selection",
    description: "Evaluate model training, deployment, monitoring, and lifecycle management platforms",
    typeLabel: "Technology • Priority 3",
    icon: Brain,
    tooltip: "Manage your AI models from training to production",
    params: {
      type: "technology",
      reportName: "MLOps & Model Lifecycle Platform Evaluation",
      technology: "MLflow",
      category: "ai_ml",
      deployment: "hybrid",
      compliance: "soc2",
      detailLevel: "2700",
      chartDensity: "14",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Compare MLflow, Kubeflow, SageMaker for experiment tracking, model registry, A/B testing, drift detection, and automated retraining"
    },
  },
  {
    title: "Container Orchestration Comparison",
    description: "Evaluate Kubernetes alternatives, managed services, and orchestration platforms for different scales",
    typeLabel: "Comparison • Priority 3",
    icon: Layers,
    tooltip: "Compare tools for running containerised applications at scale",
    params: {
      type: "comparison",
      reportName: "Container Orchestration Platform Comparison",
      entities: "Kubernetes,ECS,Nomad",
      dimensions: "complexity,scalability,cost,ecosystem,learning_curve",
      industry: "Technology",
      teamSize: "medium",
      detailLevel: "balanced",
      chartDensity: "14",
      theme: "default",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include operational overhead, multi-cloud portability, service mesh integration, and use case suitability"
    },
  },
  {
    title: "Service Mesh Evaluation",
    description: "Implement traffic management, observability, and security for microservices communication",
    typeLabel: "Technology • Priority 3",
    icon: Network,
    tooltip: "Connect and secure communication between your services",
    params: {
      type: "technology",
      reportName: "Service Mesh Architecture & Platform Selection",
      technology: "Istio",
      category: "networking",
      deployment: "kubernetes",
      compliance: "soc2",
      detailLevel: "2600",
      chartDensity: "13",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Compare Istio, Linkerd, Consul for traffic routing, mutual TLS, circuit breaking, observability, and performance overhead"
    },
  },
  {
    title: "Serverless Architecture Strategy",
    description: "Design event-driven systems with functions, managed services, and serverless databases",
    typeLabel: "Practice • Priority 3",
    icon: Zap,
    tooltip: "Run code without managing servers, paying only for what you use",
    params: {
      type: "practice",
      reportName: "Serverless & Event-Driven Architecture",
      practiceArea: "cloud_architecture",
      maturityLevel: "exploring",
      organizationSize: "mid_market",
      primaryChallenges: "scalability,cost,vendor_lock_in",
      implementationTimeline: "medium_term",
      detailLevel: "2700",
      chartDensity: "14",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Include cold start optimisation, function composition, state management, event sourcing patterns, and cost modelling"
    },
  },
  {
    title: "Edge Computing Strategy",
    description: "Deploy low-latency compute at the edge with CDN, edge functions, and regional data processing",
    typeLabel: "Technology • Priority 3",
    icon: Radar,
    tooltip: "Process data closer to your users for faster performance",
    params: {
      type: "technology",
      reportName: "Edge Computing & CDN Platform Strategy",
      technology: "Cloudflare Workers",
      category: "edge_computing",
      deployment: "edge",
      compliance: "gdpr",
      detailLevel: "2600",
      chartDensity: "12",
      theme: "vibrant",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Compare Cloudflare Workers, AWS Lambda@Edge, Fastly Compute for latency optimisation, regional compliance, and edge caching strategies"
    },
  },
  {
    title: "Multi-Cloud Strategy",
    description: "Plan workload distribution, avoid vendor lock-in, and optimise costs across cloud providers",
    typeLabel: "Practice • Priority 3",
    icon: Cloud,
    tooltip: "Use multiple cloud providers to avoid being locked into one",
    params: {
      type: "practice",
      reportName: "Multi-Cloud Architecture & Governance",
      practiceArea: "cloud_strategy",
      maturityLevel: "developing",
      organizationSize: "enterprise",
      primaryChallenges: "complexity,cost,portability",
      implementationTimeline: "long_term",
      detailLevel: "2900",
      chartDensity: "15",
      theme: "professional",
      audience: "business",
      themeMode: "dark",
      additionalContext: "Include cloud-agnostic tooling, data gravity considerations, cost arbitrage opportunities, and multi-cloud networking patterns"
    },
  },
  {
    title: "API Security Best Practices",
    description: "Implement authentication, rate limiting, threat protection, and API key management",
    typeLabel: "Practice • Priority 3",
    icon: Shield,
    tooltip: "Protect your APIs from unauthorised access and attacks",
    params: {
      type: "practice",
      reportName: "API Security & Protection Framework",
      practiceArea: "security",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: "authentication,rate_limiting,threats",
      implementationTimeline: "short_term",
      detailLevel: "2500",
      chartDensity: "12",
      theme: "professional",
      audience: "technical",
      themeMode: "dark",
      additionalContext: "Cover OAuth 2.0, JWT best practices, API key rotation, DDoS protection, input validation, and OWASP API security guidelines"
    },
  },
  
  // Generic Templates (Updated)
  {
    title: "Cloud Platform Comparison",
    description: "Compare any two vendors across 5+ dimensions with balanced analysis",
    typeLabel: "Comparison",
    icon: GitCompare,
    tooltip: "Side-by-side comparison of any cloud vendors you're considering",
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
    tooltip: "Detailed assessment of any vendor you're thinking of working with",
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
    tooltip: "Research any technology to understand if it's right for you",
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
    tooltip: "Guide for implementing any new process or practice in your team",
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

      <TooltipProvider>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {QUICK_ACTIONS.map((action) => {
            const href = buildHref(action.params);
            return (
              <Tooltip key={action.title}>
                <TooltipTrigger asChild>
                  <Card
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
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p>{action.tooltip}</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>
    </div>
  </section>
  );
};
