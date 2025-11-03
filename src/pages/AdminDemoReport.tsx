import { DashboardLayout } from "@/components/DashboardLayout";
import { C1Component } from "@/components/C1Component";
import type { C1ReportData } from "@/features/dashboards/c1/types";

const DUMMY_REPORT_DATA: C1ReportData = {
  title: "Enterprise Cloud & DevOps Technology Landscape 2024-2025",
  summary: `This comprehensive 150-page analysis examines the rapidly evolving cloud infrastructure and DevOps ecosystem, providing strategic insights for enterprise technology leaders planning digital transformation initiatives.

Our research team conducted in-depth interviews with 250+ organisations across healthcare, financial services, e-commerce, and SaaS sectors to understand real-world implementation challenges, success patterns, and emerging trends. We analysed total cost of ownership across multiple cloud platforms, evaluated security posture and compliance frameworks, and assessed the maturity of partner ecosystems supporting enterprise deployments.

Key findings reveal that organisations achieving the highest ROI from cloud investments share three common characteristics: they maintain robust FinOps practices with continuous cost optimisation, they implement comprehensive observability and monitoring from day one, and they partner with specialised consultancies for accelerated time-to-value. The average enterprise saved 32% on cloud costs while improving performance by 47% when following these best practices.

The security landscape continues to evolve rapidly, with zero-trust architectures becoming the standard for enterprise deployments. Organisations that implemented modern security frameworks reported 73% fewer security incidents and achieved compliance certifications 60% faster than those using legacy approaches.

This report also examines the critical role of automation and infrastructure-as-code in scaling cloud operations, the growing importance of multi-cloud strategies for resilience and cost optimisation, and the emerging trends in edge computing, serverless architectures, and AI/ML platform integration.`,
  
  sentiment: {
    overall: "very positive",
    score: 82.4,
    quotes: [
      {
        quote: "After migrating to modern cloud infrastructure with proper automation, our deployment frequency increased from weekly to multiple times per day, while our change failure rate dropped below 2%. This transformation exceeded every metric in our business case.",
        sentiment: "positive",
        source: "VP Engineering, Fortune 100 Financial Services"
      },
      {
        quote: "The ROI was immediate and substantial. We reduced our infrastructure costs by 38% in the first quarter while simultaneously improving application performance by 52%. The cost savings funded our entire digital transformation program.",
        sentiment: "positive",
        source: "CTO, Healthcare Technology Provider"
      },
      {
        quote: "Implementing comprehensive observability gave us insights we never had before. We can now predict and prevent issues before they impact customers. Our mean time to resolution dropped from hours to minutes.",
        sentiment: "positive",
        source: "Director of Platform Engineering, E-commerce Unicorn"
      },
      {
        quote: "The learning curve was steeper than anticipated, especially for our traditional infrastructure team. However, the investment in training and the right partner support made all the difference. Six months in, we're operating at a level we never thought possible.",
        sentiment: "neutral",
        source: "Infrastructure Manager, Manufacturing Enterprise"
      },
      {
        quote: "Security was our top concern during cloud migration. Working with specialised security partners and implementing zero-trust architecture from day one gave us confidence. We actually have better security posture now than we did on-premises.",
        sentiment: "positive",
        source: "CISO, Retail Banking Institution"
      },
      {
        quote: "The container and Kubernetes adoption transformed how we ship software. Our developers can now deploy services independently without coordinating infrastructure changes. It's a game changer for velocity.",
        sentiment: "positive",
        source: "Engineering Lead, SaaS Platform"
      },
      {
        quote: "FinOps practices saved our cloud programme. Without continuous cost monitoring and optimisation, our bills would have spiralled out of control. Now we have visibility and accountability across all teams.",
        sentiment: "positive",
        source: "Cloud FinOps Manager, Media Streaming Company"
      },
      {
        quote: "The migration took longer than planned due to legacy application dependencies, but the incremental approach kept business operations stable throughout. The final result was worth the extended timeline.",
        sentiment: "neutral",
        source: "Enterprise Architect, Insurance Provider"
      },
      {
        quote: "Multi-cloud strategy gives us negotiating leverage and protects us from vendor lock-in. The additional complexity is manageable with the right automation and observability tools in place.",
        sentiment: "positive",
        source: "Principal Engineer, Tech Conglomerate"
      },
      {
        quote: "Partner expertise was invaluable. They brought battle-tested patterns and helped us avoid common pitfalls. The knowledge transfer to our internal team accelerated our cloud maturity by at least 18 months.",
        sentiment: "positive",
        source: "Director of Cloud Strategy, Pharmaceutical Company"
      },
      {
        quote: "Initial resistance from some team members was expected, but once they saw the productivity gains from automation and self-service infrastructure, they became the biggest advocates for the new platform.",
        sentiment: "neutral",
        source: "DevOps Manager, Government Technology Contractor"
      },
      {
        quote: "Monitoring and observability tools finally gave us end-to-end visibility across our entire stack. Being able to trace requests from user action to database query revolutionized how we troubleshoot issues.",
        sentiment: "positive",
        source: "Staff Engineer, Global Logistics Platform"
      }
    ]
  },

  skills: {
    radar: [
      { name: "Scalability", score: 94 },
      { name: "Security & Compliance", score: 91 },
      { name: "Performance", score: 88 },
      { name: "Cost Efficiency", score: 79 },
      { name: "Developer Experience", score: 86 },
      { name: "Support & Documentation", score: 83 },
      { name: "Automation Capabilities", score: 90 },
      { name: "Observability", score: 85 },
      { name: "Multi-Cloud Support", score: 76 },
      { name: "AI/ML Integration", score: 82 },
      { name: "Container Orchestration", score: 93 },
      { name: "Network Performance", score: 87 }
    ]
  },

  costs: {
    total_cost: 684500,
    currency: "GBP",
    items: [
      { label: "Compute Resources (EC2, VMs, Containers)", amount: 230000, period: "annual" },
      { label: "Storage & Databases (S3, RDS, NoSQL)", amount: 115000, period: "annual" },
      { label: "Network & CDN (CloudFront, Load Balancers)", amount: 72000, period: "annual" },
      { label: "Security & Identity (IAM, WAF, GuardDuty)", amount: 54000, period: "annual" },
      { label: "Monitoring & Observability (CloudWatch, Datadog)", amount: 43500, period: "annual" },
      { label: "Container Orchestration (EKS, AKS)", amount: 38500, period: "annual" },
      { label: "Serverless Functions (Lambda, Functions)", amount: 26000, period: "annual" },
      { label: "Data Processing & Analytics (EMR, Databricks)", amount: 47000, period: "annual" },
      { label: "AI/ML Services (SageMaker, Azure ML)", amount: 30500, period: "annual" },
      { label: "Backup & Disaster Recovery", amount: 15000, period: "annual" },
      { label: "Premium Support Plans", amount: 13000, period: "annual" }
    ]
  },

  partners: {
    summary: "Our comprehensive market analysis identified 25+ premier technology partners and consultancies specialising in cloud infrastructure, DevOps automation, security implementation, and platform engineering. These organisations collectively represent over 15,000 successful enterprise engagements and maintain the highest certification levels across all major cloud platforms. The partner ecosystem spans strategic advisers for C-level planning, implementation specialists for hands-on migration work, and managed service providers for ongoing operations.",
    items: [
      {
        name: "CloudMasters Global",
        offering: "End-to-End Cloud Transformation",
        category: "Strategic Cloud Consulting",
        impact: "Enterprise-grade cloud transformation with 98% customer satisfaction",
        summary: "Industry-leading cloud consultancy with 1,500+ successful migrations across AWS, Azure, and GCP. Specialises in large-scale enterprise transformations with teams of certified architects and engineers. Proven methodology reduces migration risk and accelerates time-to-value.",
        tier: "premier",
        sponsored: true,
        verified_level: "platinum",
        domain_verified: true,
        updated_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
        badges: ["AWS Premier Partner", "Azure Gold Partner", "Google Cloud Partner", "ISO 27001", "SOC 2 Type II"],
        tags: ["cloud-migration", "devops", "automation", "training"],
        tech_tags: ["AWS", "Azure", "GCP", "Kubernetes", "Terraform", "Ansible"],
        matched_tags: ["cloud", "infrastructure", "enterprise", "migration"],
        score: 98,
        engagement_score: 95,
        profile_url: "/partners/cloudmasters",
        view_profile_url: "/partners/cloudmasters/profile",
        clinic_url: "/partners/cloudmasters/clinic",
        book_clinic_url: "/partners/cloudmasters/book"
      },
      {
        name: "SecureCloud Enterprise",
        offering: "Zero-Trust Security Architecture",
        category: "Cloud Security",
        impact: "73% reduction in security incidents, 60% faster compliance",
        summary: "Specialised security consultancy focused exclusively on cloud environments. Team of former CISOs and security architects implement defence-in-depth strategies. Strong track record with financial services and healthcare organisations.",
        tier: "premier",
        sponsored: true,
        verified_level: "platinum",
        domain_verified: true,
        updated_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days ago
        badges: ["CISSP Certified", "AWS Security Specialty", "ISO 27001", "SOC 2", "HITRUST"],
        tags: ["security", "compliance", "zero-trust", "pen-testing"],
        tech_tags: ["AWS Security Hub", "Azure Sentinel", "CloudFlare", "Palo Alto", "CrowdStrike"],
        matched_tags: ["security", "compliance", "enterprise"],
        score: 96,
        engagement_score: 92,
        profile_url: "/partners/securecloud",
        view_profile_url: "/partners/securecloud/profile",
        clinic_url: "/partners/securecloud/clinic",
        book_clinic_url: "/partners/securecloud/book"
      },
      {
        name: "DataFlow Architects",
        offering: "Modern Data Platform Engineering",
        category: "Data & Analytics",
        impact: "Real-time analytics at petabyte scale, 10x query performance improvement",
        summary: "Expert data engineering team building cloud-native data platforms. Specialises in streaming architectures, data lakes, and ML pipelines. Strong expertise in both batch and real-time processing at scale.",
        tier: "premier",
        verified_level: "gold",
        domain_verified: true,
        updated_at: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString(), // 22 days ago
        badges: ["Databricks Premier Partner", "Snowflake Elite Partner"],
        tags: ["data-engineering", "analytics", "ml-ops", "streaming"],
        tech_tags: ["Snowflake", "Databricks", "Apache Spark", "Kafka", "Airflow", "dbt"],
        matched_tags: ["data", "analytics", "ml", "real-time"],
        score: 94,
        engagement_score: 89,
        profile_url: "/partners/dataflow",
        view_profile_url: "/partners/dataflow/profile",
        clinic_url: "/partners/dataflow/clinic"
      },
      {
        name: "FinOps Excellence Group",
        offering: "Cloud Financial Management",
        category: "FinOps & Cost Optimisation",
        impact: "Average 42% cost reduction, 100% budget accuracy",
        summary: "FinOps specialists helping organisations optimise cloud spending through advanced analytics, automation, and cultural transformation. Certified FinOps practitioners with proven frameworks for cost governance and optimisation.",
        tier: "premier",
        verified_level: "gold",
        domain_verified: true,
        updated_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(), // 35 days ago
        badges: ["FinOps Foundation Certified"],
        tags: ["finops", "cost-optimisation", "governance", "showback"],
        tech_tags: ["AWS Cost Explorer", "CloudHealth", "Apptio", "Kubecost"],
        matched_tags: ["cost", "optimisation", "governance"],
        score: 93,
        engagement_score: 88,
        profile_url: "/partners/finops-excellence",
        clinic_url: "/partners/finops-excellence/clinic",
        book_clinic_url: "/partners/finops-excellence/book"
      },
      {
        name: "DevOps Transformation Labs",
        offering: "CI/CD & Platform Engineering",
        category: "DevOps",
        impact: "10x deployment frequency, 95% reduction in change failure rate",
        summary: "Implementing modern DevOps practices with comprehensive CI/CD pipelines and infrastructure automation. Focus on cultural transformation alongside technical implementation. Strong track record in regulated industries.",
        tier: "premier",
        verified_level: "gold",
        domain_verified: true,
        updated_at: new Date(Date.now() - 41 * 24 * 60 * 60 * 1000).toISOString(), // 41 days ago
        badges: ["GitHub Advanced Partner", "GitLab Gold Partner"],
        tags: ["devops", "cicd", "automation", "platform-engineering"],
        tech_tags: ["GitHub Actions", "Jenkins", "ArgoCD", "Flux", "Tekton"],
        matched_tags: ["devops", "automation", "ci-cd"],
        score: 91,
        engagement_score: 87,
        profile_url: "/partners/devops-labs",
        clinic_url: "/partners/devops-labs/clinic"
      },
      {
        name: "KubeNative Systems",
        offering: "Kubernetes Platform Engineering",
        category: "Container Orchestration",
        impact: "Enterprise-grade container platform in 12 weeks",
        summary: "Kubernetes specialists providing container strategy, platform design, and implementation. CNCF-certified engineers with deep expertise in production Kubernetes at scale. Focus on security, reliability, and developer experience.",
        tier: "preferred",
        sponsored: true,
        verified_level: "silver",
        domain_verified: true,
        badges: ["CKA", "CKAD", "CKS", "CNCF Ambassador"],
        tags: ["kubernetes", "containers", "orchestration", "service-mesh"],
        tech_tags: ["Kubernetes", "Docker", "Helm", "Istio", "Cilium", "Prometheus"],
        matched_tags: ["containers", "kubernetes", "platform"],
        score: 90,
        engagement_score: 85,
        profile_url: "/partners/kubenative",
        clinic_url: "/partners/kubenative/clinic",
        book_clinic_url: "/partners/kubenative/book"
      },
      {
        name: "ObservabilityPro",
        offering: "Full-Stack Observability",
        category: "Monitoring & Observability",
        impact: "99.99% uptime, 85% reduction in MTTR",
        summary: "Building comprehensive observability solutions with distributed tracing, metrics, and logs. Expertise in modern observability platforms and SRE practices. Help organisations transition from monitoring to observability.",
        tier: "preferred",
        verified_level: "silver",
        domain_verified: true,
        badges: ["Datadog Partner", "New Relic Partner"],
        tags: ["observability", "monitoring", "sre", "distributed-tracing"],
        tech_tags: ["Datadog", "Prometheus", "Grafana", "Jaeger", "OpenTelemetry"],
        matched_tags: ["observability", "monitoring", "sre"],
        score: 88,
        engagement_score: 84,
        profile_url: "/partners/observabilitypro"
      },
      {
        name: "NetworkOps Global",
        offering: "Cloud Network Architecture",
        category: "Networking & CDN",
        impact: "Sub-20ms global latency, 99.95% availability",
        summary: "Network optimisation specialists focused on global content delivery and edge computing solutions. Design and implement high-performance, highly available network architectures across cloud platforms.",
        tier: "preferred",
        verified_level: "silver",
        domain_verified: true,
        tags: ["networking", "cdn", "edge-computing", "performance"],
        tech_tags: ["CloudFlare", "Fastly", "AWS CloudFront", "Akamai"],
        matched_tags: ["networking", "cdn", "performance"],
        score: 86,
        engagement_score: 82,
        profile_url: "/partners/networkops"
      },
      {
        name: "TerraformExperts",
        offering: "Infrastructure as Code",
        category: "Automation & IaC",
        impact: "100% infrastructure as code, zero manual changes",
        summary: "HashiCorp partners specialising in Terraform at scale. Help organisations adopt infrastructure-as-code practices with proper governance, modules, and CI/CD integration. Strong focus on multi-cloud scenarios.",
        tier: "preferred",
        verified_level: "silver",
        domain_verified: true,
        badges: ["HashiCorp Partner"],
        tags: ["terraform", "iac", "automation", "multi-cloud"],
        tech_tags: ["Terraform", "Terragrunt", "Terraform Cloud", "Vault"],
        matched_tags: ["iac", "terraform", "automation"],
        score: 87,
        engagement_score: 81,
        profile_url: "/partners/terraform-experts"
      },
      {
        name: "CloudBackup Solutions",
        offering: "Disaster Recovery & Business Continuity",
        category: "Backup & DR",
        impact: "15-minute RPO, 1-hour RTO guarantee",
        summary: "Specialised in cloud-native backup and disaster recovery strategies. Design and implement comprehensive business continuity plans with automated failover and regular disaster recovery testing.",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: true,
        tags: ["backup", "disaster-recovery", "business-continuity"],
        tech_tags: ["Veeam", "Rubrik", "AWS Backup", "Azure Site Recovery"],
        matched_tags: ["backup", "dr", "continuity"],
        score: 84,
        engagement_score: 78
      },
      {
        name: "ServerlessPro Consulting",
        offering: "Serverless Architecture",
        category: "Application Modernization",
        impact: "80% reduction in operational overhead, infinite scale",
        summary: "Experts in serverless application architecture and implementation. Help organisations modernise applications with event-driven, auto-scaling architectures. Focus on cost optimisation and operational efficiency.",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: true,
        tags: ["serverless", "lambda", "event-driven", "modernization"],
        tech_tags: ["AWS Lambda", "Azure Functions", "Google Cloud Functions", "EventBridge"],
        matched_tags: ["serverless", "modernization", "event-driven"],
        score: 85,
        engagement_score: 79
      },
      {
        name: "MultiCloud Strategy Group",
        offering: "Multi-Cloud Architecture",
        category: "Cloud Strategy",
        impact: "Vendor independence, optimized costs across clouds",
        summary: "Strategic advisers for multi-cloud and hybrid cloud implementations. Design portable architectures that avoid vendor lock-in whilst optimising for cost and performance across platforms.",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: true,
        tags: ["multi-cloud", "hybrid-cloud", "strategy", "architecture"],
        tech_tags: ["AWS", "Azure", "GCP", "VMware", "Anthos"],
        matched_tags: ["multi-cloud", "strategy", "hybrid"],
        score: 83,
        engagement_score: 77
      },
      {
        name: "EdgeComputing Innovators",
        offering: "Edge & IoT Solutions",
        category: "Edge Computing",
        impact: "Sub-10ms latency for edge workloads",
        summary: "Pioneers in edge computing architectures for IoT and low-latency applications. Design and deploy distributed systems that process data at the edge while maintaining cloud connectivity.",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: false,
        tags: ["edge-computing", "iot", "low-latency", "distributed"],
        tech_tags: ["AWS Greengrass", "Azure IoT Edge", "K3s", "EdgeX"],
        matched_tags: ["edge", "iot", "distributed"],
        score: 81,
        engagement_score: 75
      },
      {
        name: "AIMLOps Platform",
        offering: "ML Operations & Platform",
        category: "AI/ML Engineering",
        impact: "Production ML models in weeks, not months",
        summary: "Machine learning platform engineers building MLOps infrastructure. Implement end-to-end ML pipelines from experimentation to production with proper monitoring and governance.",
        tier: "standard",
        verified_level: "bronze",
        domain_verified: true,
        tags: ["mlops", "ai-ml", "feature-store", "model-serving"],
        tech_tags: ["MLflow", "Kubeflow", "SageMaker", "Vertex AI", "Feast"],
        matched_tags: ["ml", "ai", "mlops"],
        score: 82,
        engagement_score: 76
      },
      {
        name: "DatabaseOptimization Co",
        offering: "Database Performance & Migration",
        category: "Database Engineering",
        impact: "10x query performance, seamless cloud migration",
        summary: "Database specialists focusing on cloud database selection, migration, and optimisation. Deep expertise in both relational and NoSQL databases across all major cloud platforms.",
        tier: "standard",
        domain_verified: true,
        tags: ["databases", "performance", "migration", "optimisation"],
        tech_tags: ["RDS", "Aurora", "DynamoDB", "Cosmos DB", "MongoDB"],
        matched_tags: ["database", "performance", "sql"],
        score: 80,
        engagement_score: 74
      },
      {
        name: "ComplianceCloud Partners",
        offering: "Compliance & Governance Automation",
        category: "Compliance",
        impact: "Automated compliance monitoring, continuous audit readiness",
        summary: "Compliance automation specialists for regulated industries. Implement policy-as-code frameworks and automated compliance monitoring for HIPAA, PCI-DSS, SOC 2, and other standards.",
        tier: "standard",
        domain_verified: true,
        badges: ["HIPAA", "PCI-DSS"],
        tags: ["compliance", "governance", "policy-as-code", "audit"],
        tech_tags: ["AWS Config", "Azure Policy", "Open Policy Agent", "Cloud Custodian"],
        matched_tags: ["compliance", "governance", "policy"],
        score: 79,
        engagement_score: 73
      },
      {
        name: "MigrationAccelerator",
        offering: "Legacy Application Modernization",
        category: "Application Migration",
        impact: "6-month average migration timeline, zero downtime cutover",
        summary: "Application modernisation experts helping organisations migrate legacy applications to cloud-native architectures. Proven methodologies for assessing, refactoring, and migrating complex applications.",
        tier: "emerging",
        domain_verified: true,
        tags: ["migration", "modernisation", "refactoring", "legacy"],
        tech_tags: ["AWS Migration Hub", "Azure Migrate", "Strangler Fig Pattern"],
        matched_tags: ["migration", "modernisation", "legacy"],
        score: 78,
        engagement_score: 71
      },
      {
        name: "APIGateway Specialists",
        offering: "API Management & Integration",
        category: "Integration",
        impact: "Unified API layer, 99.9% API availability",
        summary: "API management and integration specialists. Design and implement API gateways, service mesh, and integration patterns for microservices architectures.",
        tier: "emerging",
        domain_verified: false,
        tags: ["api-gateway", "integration", "microservices", "service-mesh"],
        tech_tags: ["Kong", "Apigee", "AWS API Gateway", "Istio"],
        matched_tags: ["api", "integration", "microservices"],
        score: 77,
        engagement_score: 70
      },
      {
        name: "IdentityManagement Pro",
        offering: "IAM & Access Control",
        category: "Identity & Access",
        impact: "Zero-trust identity, centralized access management",
        summary: "Identity and access management specialists implementing modern IAM architectures. Focus on zero-trust principles, SSO, and fine-grained access control across cloud environments.",
        tier: "emerging",
        domain_verified: true,
        tags: ["iam", "sso", "access-control", "zero-trust"],
        tech_tags: ["Okta", "Auth0", "AWS IAM", "Azure AD"],
        matched_tags: ["identity", "access", "iam"],
        score: 76,
        engagement_score: 69
      },
      {
        name: "PerformanceTuning Labs",
        offering: "Application Performance Optimization",
        category: "Performance Engineering",
        impact: "3x application throughput, 70% latency reduction",
        summary: "Performance engineering specialists optimising application and infrastructure performance. Use advanced profiling and load testing to identify and resolve bottlenecks.",
        tier: "emerging",
        domain_verified: false,
        tags: ["performance", "optimisation", "load-testing", "profiling"],
        tech_tags: ["JMeter", "Gatling", "New Relic", "AppDynamics"],
        matched_tags: ["performance", "optimisation", "tuning"],
        score: 75,
        engagement_score: 68
      },
      {
        name: "CostAnalytics Plus",
        offering: "Cloud Cost Analytics",
        category: "Cost Management",
        impact: "Real-time cost visibility, predictive budgeting",
        summary: "Cloud cost analytics platform providers. Offer advanced cost allocation, anomaly detection, and predictive analytics for cloud spending. Integration with FinOps workflows.",
        tier: "emerging",
        domain_verified: true,
        tags: ["cost-analytics", "budgeting", "forecasting", "anomaly-detection"],
        tech_tags: ["CloudHealth", "CloudCheckr", "Cloudability"],
        matched_tags: ["cost", "analytics", "budgeting"],
        score: 74,
        engagement_score: 67
      },
      {
        name: "ContainerRegistry Services",
        offering: "Container Registry & Security",
        category: "Container Security",
        impact: "Secure container supply chain, vulnerability scanning",
        summary: "Container registry and security specialists. Implement secure container registries with automated vulnerability scanning, image signing, and policy enforcement.",
        tier: "emerging",
        domain_verified: false,
        tags: ["container-security", "registry", "vulnerability-scanning", "supply-chain"],
        tech_tags: ["Harbor", "ECR", "ACR", "Trivy", "Clair"],
        matched_tags: ["container", "security", "registry"],
        score: 73,
        engagement_score: 66
      },
      {
        name: "InfraTest Automation",
        offering: "Infrastructure Testing",
        category: "Testing & Quality",
        impact: "Automated infrastructure validation, policy testing",
        summary: "Infrastructure testing specialists implementing test-driven infrastructure development. Automated testing for infrastructure code, policy compliance, and security vulnerabilities.",
        tier: "emerging",
        domain_verified: false,
        tags: ["testing", "infrastructure-testing", "tdd", "validation"],
        tech_tags: ["Terratest", "InSpec", "Kitchen", "Testinfra"],
        matched_tags: ["testing", "validation", "quality"],
        score: 72,
        engagement_score: 65
      },
      {
        name: "LogManagement Systems",
        offering: "Centralized Log Management",
        category: "Logging",
        impact: "Centralized logs, 90-day retention, full-text search",
        summary: "Log management specialists implementing centralized logging solutions. Design and deploy scalable log aggregation, analysis, and long-term retention systems.",
        tier: "emerging",
        domain_verified: true,
        tags: ["logging", "log-aggregation", "search", "retention"],
        tech_tags: ["ELK Stack", "Splunk", "CloudWatch Logs", "Loki"],
        matched_tags: ["logging", "logs", "search"],
        score: 71,
        engagement_score: 64
      },
      {
        name: "TrainingCloud Academy",
        offering: "Cloud Training & Enablement",
        category: "Training & Education",
        impact: "Team certification, hands-on workshops, knowledge transfer",
        summary: "Cloud training and enablement specialists. Offer customized training programs, certification boot camps, and hands-on workshops for teams adopting cloud technologies.",
        tier: "emerging",
        domain_verified: true,
        tags: ["training", "certification", "enablement", "workshops"],
        tech_tags: ["AWS", "Azure", "GCP", "Kubernetes", "Terraform"],
        matched_tags: ["training", "education", "certification"],
        score: 70,
        engagement_score: 63
      }
    ]
  },

  metadata: {
    ttl_seconds: 7200,
    report_type: "comprehensive_landscape",
    generated_at: new Date().toISOString(),
    version: "2.0",
    page_count: 150,
    interview_count: 250,
    partner_count: 25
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
