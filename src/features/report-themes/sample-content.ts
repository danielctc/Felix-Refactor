/**
 * Sample report content generator for theme preview
 * Generates realistic sample reports for different types
 */

export type ReportType = 'technology' | 'vendor' | 'practice' | 'comparison';

export function generateSampleReport(type: ReportType) {
  const samples = {
    technology: {
      title: "Kubernetes Container Orchestration",
      executiveSummary: {
        heading: "Executive Summary",
        intro: "Kubernetes has emerged as the de facto standard for container orchestration, enabling organizations to deploy, scale, and manage containerized applications efficiently. This report examines the current state of Kubernetes adoption, key features, and implementation considerations."
      },
      sections: [
        {
          component: "TextContent",
          props: {
            heading: "Market Overview",
            content: "The container orchestration market has experienced exponential growth, with Kubernetes commanding over 88% market share. Enterprise adoption continues to accelerate, driven by cloud-native transformation initiatives and the need for scalable infrastructure."
          }
        },
        {
          component: "BarChart",
          props: {
            heading: "Adoption Rates by Industry",
            data: [
              { name: "Technology", value: 92 },
              { name: "Financial Services", value: 78 },
              { name: "Healthcare", value: 65 },
              { name: "Retail", value: 71 },
              { name: "Manufacturing", value: 58 }
            ],
            dataKey: "value",
            categoryKey: "name"
          }
        },
        {
          component: "Callout",
          props: {
            type: "info",
            title: "Key Insight",
            content: "Organizations using Kubernetes report 40% faster deployment cycles and 35% reduction in infrastructure costs."
          }
        },
        {
          component: "TextContent",
          props: {
            heading: "Core Capabilities",
            content: "Kubernetes provides automated deployment, scaling, and management of containerized applications. Key features include service discovery, load balancing, storage orchestration, and self-healing capabilities that automatically restart failed containers."
          }
        }
      ]
    },
    vendor: {
      title: "Salesforce CRM Platform Analysis",
      executiveSummary: {
        heading: "Executive Summary",
        intro: "Salesforce continues to dominate the CRM market with comprehensive features, robust ecosystem, and continuous innovation. This analysis evaluates Salesforce's positioning, pricing, and suitability for enterprise requirements."
      },
      sections: [
        {
          component: "TextContent",
          props: {
            heading: "Vendor Overview",
            content: "Salesforce is the world's leading CRM platform, serving over 150,000 customers globally. The platform offers Sales Cloud, Service Cloud, Marketing Cloud, and Commerce Cloud, providing end-to-end customer relationship management."
          }
        },
        {
          component: "PieChart",
          props: {
            heading: "Market Share Distribution",
            data: [
              { name: "Salesforce", value: 23.8 },
              { name: "Microsoft", value: 4.3 },
              { name: "Oracle", value: 3.7 },
              { name: "SAP", value: 3.2 },
              { name: "Others", value: 65.0 }
            ],
            dataKey: "value",
            categoryKey: "name"
          }
        },
        {
          component: "Callout",
          props: {
            type: "success",
            title: "Strengths",
            content: "Industry-leading platform with extensive customization options, robust AppExchange ecosystem with 7,000+ applications, and proven scalability for enterprise deployments."
          }
        },
        {
          component: "Table",
          props: {
            heading: "Pricing Tiers",
            data: {
              headers: ["Edition", "Price/User/Month", "Key Features"],
              rows: [
                ["Essentials", "$25", "Basic CRM, up to 10 users"],
                ["Professional", "$75", "Complete CRM, unlimited users"],
                ["Enterprise", "$150", "Advanced customization, 24/7 support"],
                ["Unlimited", "$300", "Unlimited CRM power, premier success"]
              ]
            }
          }
        }
      ]
    },
    practice: {
      title: "Agile Development Methodology",
      executiveSummary: {
        heading: "Executive Summary",
        intro: "Agile development has transformed how software teams deliver value, emphasizing iterative progress, collaboration, and adaptability. This guide introduces core Agile principles and practical implementation steps for teams new to the methodology."
      },
      sections: [
        {
          component: "TextContent",
          props: {
            heading: "What is Agile?",
            content: "Agile is an iterative approach to software development that delivers work in small, consumable increments. Unlike traditional waterfall methods, Agile teams work in short cycles called sprints, typically 1-4 weeks, continuously improving their process and product."
          }
        },
        {
          component: "LineChart",
          props: {
            heading: "Team Velocity Over Sprints",
            data: [
              { sprint: "Sprint 1", points: 18 },
              { sprint: "Sprint 2", points: 22 },
              { sprint: "Sprint 3", points: 28 },
              { sprint: "Sprint 4", points: 31 },
              { sprint: "Sprint 5", points: 35 },
              { sprint: "Sprint 6", points: 38 }
            ],
            dataKey: "points",
            categoryKey: "sprint"
          }
        },
        {
          component: "Callout",
          props: {
            type: "tip",
            title: "Getting Started",
            content: "Begin with daily 15-minute stand-up meetings where team members share what they did yesterday, what they'll do today, and any blockers. This simple practice dramatically improves team communication."
          }
        },
        {
          component: "TextContent",
          props: {
            heading: "Core Ceremonies",
            content: "Agile teams participate in four key ceremonies: Sprint Planning to decide what work to tackle, Daily Standup for synchronization, Sprint Review to demonstrate completed work, and Sprint Retrospective to reflect and improve."
          }
        }
      ]
    },
    comparison: {
      title: "AWS vs Azure: Cloud Platform Comparison",
      executiveSummary: {
        heading: "Executive Summary",
        intro: "Amazon Web Services and Microsoft Azure represent the two largest cloud platforms, each offering distinct advantages. This comparison evaluates both platforms across key dimensions to inform strategic cloud adoption decisions."
      },
      sections: [
        {
          component: "TextContent",
          props: {
            heading: "Platform Overview",
            content: "AWS pioneered cloud computing and maintains the largest market share with the broadest service portfolio. Azure leverages Microsoft's enterprise relationships and offers superior integration with Windows-based infrastructure and development tools."
          }
        },
        {
          component: "Table",
          props: {
            heading: "Feature Comparison",
            data: {
              headers: ["Feature", "AWS", "Azure"],
              rows: [
                ["Market Share", "32%", "23%"],
                ["Global Regions", "31", "60+"],
                ["Compute Services", "25+", "20+"],
                ["Free Tier", "12 months", "12 months"],
                ["Enterprise Support", "$15,000/mo", "$10,000/mo"]
              ]
            }
          }
        },
        {
          component: "BarChart",
          props: {
            heading: "Performance Benchmarks (Lower is Better)",
            data: [
              { metric: "Compute Speed", AWS: 1.2, Azure: 1.1 },
              { metric: "Storage Latency", AWS: 15, Azure: 18 },
              { metric: "Network Bandwidth", AWS: 95, Azure: 92 },
              { metric: "API Response", AWS: 120, Azure: 135 }
            ],
            dataKey: "AWS",
            categoryKey: "metric"
          }
        },
        {
          component: "Callout",
          props: {
            type: "warning",
            title: "Decision Factors",
            content: "Choose AWS for broader service selection and mature ecosystem. Select Azure for Microsoft integration, hybrid cloud scenarios, and enterprise licensing alignment."
          }
        }
      ]
    }
  };

  return samples[type];
}
