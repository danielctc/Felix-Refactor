import { DashboardLayout } from "@/components/DashboardLayout";
import { C1Component } from "@/components/C1Component";
import type { C1ReportData } from "@/features/dashboards/c1/types";

const DUMMY_REPORT_DATA: C1ReportData = {
  title: "Cloud Infrastructure Comparison 2024",
  summary: "A comprehensive analysis of leading cloud service providers, examining their performance, cost-effectiveness, and market positioning. This report evaluates AWS, Azure, and Google Cloud Platform across multiple dimensions including technical capabilities, pricing structures, and partner ecosystem strength.",
  
  sentiment: {
    overall: "positive",
    score: 78,
    quotes: [
      {
        quote: "The performance improvements we've seen after migrating to this platform exceeded our expectations by 40%",
        sentiment: "positive",
        source: "Enterprise CTO, Fortune 500 Company"
      },
      {
        quote: "Cost optimization features helped us reduce our monthly cloud spending by nearly 30% without sacrificing performance",
        sentiment: "positive",
        source: "DevOps Manager, SaaS Startup"
      },
      {
        quote: "Integration with our existing tools was seamless, and the support team was incredibly responsive",
        sentiment: "positive",
        source: "Platform Engineer, Healthcare Tech"
      },
      {
        quote: "While the learning curve was steep initially, the documentation and community resources were invaluable",
        sentiment: "neutral",
        source: "Technical Lead, E-commerce Platform"
      }
    ]
  },

  skills: {
    radar: [
      { name: "Scalability", score: 92 },
      { name: "Security", score: 88 },
      { name: "Performance", score: 85 },
      { name: "Cost Efficiency", score: 76 },
      { name: "Developer Experience", score: 82 },
      { name: "Support Quality", score: 79 }
    ]
  },

  costs: {
    total_cost: 148500,
    currency: "USD",
    items: [
      { label: "Compute Resources", amount: 62000, period: "annual" },
      { label: "Storage & Databases", amount: 34500, period: "annual" },
      { label: "Network & CDN", amount: 18000, period: "annual" },
      { label: "Security & Compliance", amount: 15000, period: "annual" },
      { label: "Monitoring & Analytics", amount: 12000, period: "annual" },
      { label: "Support Plan", amount: 7000, period: "annual" }
    ]
  },

  partners: {
    summary: "Our analysis identified 8 premier partners specializing in cloud infrastructure and DevOps solutions. These organizations demonstrated exceptional expertise in cloud migration, security implementation, and cost optimization strategies.",
    items: [
      {
        name: "CloudMasters Inc",
        offering: "Cloud Migration & Optimization",
        category: "Infrastructure",
        impact: "Enterprise-grade cloud transformation",
        summary: "Leading cloud consultancy with 500+ successful migrations and certified expertise across all major platforms",
        tier: "premier",
        sponsored: true,
        verified_level: "platinum",
        domain_verified: true,
        badges: ["AWS Advanced Partner", "Azure Gold", "Google Cloud Partner"],
        tags: ["cloud-migration", "devops", "automation"],
        tech_tags: ["AWS", "Azure", "GCP", "Kubernetes", "Terraform"],
        matched_tags: ["cloud", "infrastructure", "devops"],
        score: 95,
        engagement_score: 88,
        profile_url: "/partners/cloudmasters",
        view_profile_url: "/partners/cloudmasters/profile",
        clinic_url: "/partners/cloudmasters/clinic",
        book_clinic_url: "/partners/cloudmasters/book"
      },
      {
        name: "SecureCloud Solutions",
        offering: "Cloud Security & Compliance",
        category: "Security",
        impact: "Zero-trust architecture implementation",
        summary: "Specialized in securing cloud environments with comprehensive compliance frameworks and threat detection",
        tier: "premier",
        verified_level: "gold",
        domain_verified: true,
        badges: ["ISO 27001", "SOC 2 Type II"],
        tags: ["security", "compliance", "zero-trust"],
        tech_tags: ["AWS Security Hub", "Azure Sentinel", "CloudFlare"],
        matched_tags: ["security", "compliance"],
        score: 91,
        engagement_score: 82,
        profile_url: "/partners/securecloud"
      },
      {
        name: "DataFlow Architects",
        offering: "Data Pipeline & Analytics",
        category: "Data Engineering",
        impact: "Real-time data processing at scale",
        summary: "Expert team building scalable data infrastructure and analytics platforms for enterprise clients",
        tier: "preferred",
        verified_level: "silver",
        domain_verified: true,
        badges: ["Databricks Partner"],
        tags: ["data-engineering", "analytics", "ml-ops"],
        tech_tags: ["Snowflake", "Databricks", "Apache Spark"],
        matched_tags: ["data", "analytics"],
        score: 87,
        engagement_score: 79,
        profile_url: "/partners/dataflow"
      },
      {
        name: "CostOptimize Pro",
        offering: "FinOps & Cost Management",
        category: "Financial Operations",
        impact: "Average 35% cost reduction",
        summary: "FinOps specialists helping organizations optimize cloud spending through advanced analytics and automation",
        tier: "preferred",
        verified_level: "silver",
        domain_verified: true,
        tags: ["finops", "cost-optimization"],
        tech_tags: ["AWS Cost Explorer", "CloudHealth"],
        matched_tags: ["cost", "optimization"],
        score: 84,
        engagement_score: 75
      },
      {
        name: "DevOps Accelerators",
        offering: "CI/CD & Automation",
        category: "DevOps",
        impact: "10x faster deployment cycles",
        summary: "Implementing modern DevOps practices with comprehensive CI/CD pipelines and infrastructure automation",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: true,
        tags: ["devops", "cicd", "automation"],
        tech_tags: ["GitHub Actions", "Jenkins", "ArgoCD"],
        matched_tags: ["devops", "automation"],
        score: 81,
        engagement_score: 71
      },
      {
        name: "ContainerExperts",
        offering: "Kubernetes & Containerization",
        category: "Infrastructure",
        impact: "Seamless container orchestration",
        summary: "Kubernetes specialists providing container strategy, migration, and ongoing platform management",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: false,
        tags: ["kubernetes", "containers", "orchestration"],
        tech_tags: ["Kubernetes", "Docker", "Helm"],
        matched_tags: ["containers", "kubernetes"],
        score: 78,
        engagement_score: 68
      },
      {
        name: "MonitorPro Systems",
        offering: "Observability & Monitoring",
        category: "Operations",
        impact: "99.99% uptime guaranteed",
        summary: "Building comprehensive observability solutions with advanced monitoring, logging, and alerting capabilities",
        tier: "standard",
        tags: ["monitoring", "observability", "alerting"],
        tech_tags: ["Datadog", "Prometheus", "Grafana"],
        matched_tags: ["monitoring", "observability"],
        score: 75,
        engagement_score: 65
      },
      {
        name: "NetworkOps Global",
        offering: "Network Architecture & CDN",
        category: "Networking",
        impact: "Sub-50ms global latency",
        summary: "Network optimization specialists focused on global content delivery and edge computing solutions",
        tier: "emerging",
        tags: ["networking", "cdn", "edge-computing"],
        tech_tags: ["CloudFlare", "Fastly", "AWS CloudFront"],
        matched_tags: ["networking", "cdn"],
        score: 72,
        engagement_score: 61
      }
    ]
  },

  metadata: {
    ttl_seconds: 3600,
    report_type: "comparison",
    generated_at: new Date().toISOString(),
    version: "1.0"
  }
};

function AdminDemoReportContent() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Crayon UI Demo Report</h1>
        <p className="text-muted-foreground">
          A showcase of the C1 component rendering system with sample data demonstrating all available widgets and visualizations.
        </p>
      </div>

      <C1Component data={DUMMY_REPORT_DATA} />
    </div>
  );
}

export default function AdminDemoReport() {
  return (
    <DashboardLayout>
      <AdminDemoReportContent />
    </DashboardLayout>
  );
}
