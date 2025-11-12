/**
 * Built-in wizard schemas for import into custom wizards system
 */
import { CLOUD_REPATRIATION_WIZARD } from "./wizards/cloudRepatriationWizard";

export const builtInWizards = [
  {
    name: "Practice Report - Comprehensive",
    slug: "practice-report-comprehensive",
    description: "Evaluate and implement best practices across your organization with maturity assessments, challenges, and success metrics",
    wizard_type: "practice",
    practice_area: null,
    technology: null,
    form_schema: {
      sections: [
        {
          id: "basics",
          title: "Practice Area & Maturity",
          description: "Define the practice area and your current maturity level"
        },
        {
          id: "context",
          title: "Organizational Context",
          description: "Tell us about your organization and current state"
        },
        {
          id: "goals",
          title: "Goals & Success Metrics",
          description: "Define what success looks like for this initiative"
        }
      ],
      fields: [
        {
          id: "reportName",
          section: "basics",
          type: "text",
          label: "Report Name",
          placeholder: "e.g., DevOps Transformation Strategy 2024",
          required: true
        },
        {
          id: "practiceArea",
          section: "basics",
          type: "select",
          label: "Practice Area",
          required: true,
          options: [
            { value: "agile", label: "Agile & Scrum" },
            { value: "devops", label: "DevOps" },
            { value: "devsecops", label: "DevSecOps" },
            { value: "sre", label: "Site Reliability Engineering (SRE)" },
            { value: "cloud", label: "Cloud Native" },
            { value: "platform", label: "Platform Engineering" },
            { value: "testing", label: "Test Automation" },
            { value: "ci_cd", label: "CI/CD" },
            { value: "observability", label: "Observability" },
            { value: "security", label: "Security" }
          ]
        },
        {
          id: "maturityLevel",
          section: "basics",
          type: "select",
          label: "Current Maturity Level",
          required: true,
          options: [
            { value: "initial", label: "Initial - Ad hoc processes" },
            { value: "developing", label: "Developing - Basic practices in place" },
            { value: "defined", label: "Defined - Standardized processes" },
            { value: "managed", label: "Managed - Measured and controlled" },
            { value: "optimizing", label: "Optimizing - Continuous improvement" }
          ]
        },
        {
          id: "organizationSize",
          section: "context",
          type: "select",
          label: "Organization Size",
          required: true,
          options: [
            { value: "startup", label: "Startup (1-50)" },
            { value: "small", label: "Small (51-200)" },
            { value: "mid_market", label: "Mid-Market (201-1000)" },
            { value: "enterprise", label: "Enterprise (1000+)" }
          ]
        },
        {
          id: "currentState",
          section: "context",
          type: "textarea",
          label: "Current State",
          placeholder: "Describe your current practices, tools, and challenges...",
          rows: 4
        },
        {
          id: "primaryChallenges",
          section: "context",
          type: "checkbox",
          label: "Primary Challenges",
          required: true,
          options: [
            { value: "adoption", label: "Low adoption rates" },
            { value: "resistance", label: "Cultural resistance" },
            { value: "skills", label: "Skills gap" },
            { value: "tools", label: "Inadequate tooling" },
            { value: "process", label: "Process inefficiencies" },
            { value: "compliance", label: "Compliance requirements" }
          ]
        },
        {
          id: "implementationTimeline",
          section: "goals",
          type: "select",
          label: "Implementation Timeline",
          required: true,
          options: [
            { value: "immediate", label: "Immediate (0-3 months)" },
            { value: "short_term", label: "Short-term (3-6 months)" },
            { value: "medium_term", label: "Medium-term (6-12 months)" },
            { value: "long_term", label: "Long-term (12+ months)" }
          ]
        },
        {
          id: "successMetrics",
          section: "goals",
          type: "checkbox",
          label: "Success Metrics",
          required: true,
          options: [
            { value: "deployment_frequency", label: "Deployment frequency" },
            { value: "lead_time", label: "Lead time for changes" },
            { value: "mttr", label: "Mean time to recovery" },
            { value: "change_failure", label: "Change failure rate" },
            { value: "satisfaction", label: "Team satisfaction" },
            { value: "quality", label: "Code quality metrics" }
          ]
        },
        {
          id: "additionalContext",
          section: "goals",
          type: "textarea",
          label: "Additional Context",
          placeholder: "Any specific requirements, constraints, or goals...",
          rows: 4
        },
        {
          id: "isConfidential",
          section: "basics",
          type: "checkbox",
          label: "Mark as Confidential",
          options: [{ value: "true", label: "This report contains sensitive information" }]
        }
      ]
    },
    system_prompt: "Generate a comprehensive practice report analyzing the selected practice area, current maturity level, organizational context, and implementation roadmap. Include detailed analysis of challenges, recommended practices, implementation timeline, and success metrics.",
    is_active: true,
    is_published: true
  },
  {
    name: "Technology Evaluation - Comprehensive",
    slug: "technology-evaluation-comprehensive",
    description: "Evaluate technologies with detailed analysis of features, integrations, compliance, and total cost of ownership",
    wizard_type: "technology",
    practice_area: null,
    technology: null,
    form_schema: {
      sections: [
        {
          id: "basics",
          title: "Technology Details",
          description: "Tell us about the technology you're evaluating"
        },
        {
          id: "requirements",
          title: "Requirements & Integration",
          description: "Define your technical and business requirements"
        },
        {
          id: "evaluation",
          title: "Evaluation Criteria",
          description: "What factors matter most for your decision?"
        }
      ],
      fields: [
        {
          id: "reportName",
          section: "basics",
          type: "text",
          label: "Report Name",
          placeholder: "e.g., Kubernetes Platform Evaluation 2024",
          required: true
        },
        {
          id: "technology",
          section: "basics",
          type: "text",
          label: "Technology Name",
          placeholder: "e.g., Kubernetes, PostgreSQL, React",
          required: true
        },
        {
          id: "category",
          section: "basics",
          type: "select",
          label: "Technology Category",
          required: true,
          options: [
            { value: "infrastructure", label: "Infrastructure & Platform" },
            { value: "database", label: "Database" },
            { value: "frontend", label: "Frontend Framework" },
            { value: "backend", label: "Backend Framework" },
            { value: "devops", label: "DevOps & CI/CD" },
            { value: "security", label: "Security" },
            { value: "monitoring", label: "Monitoring & Observability" },
            { value: "messaging", label: "Messaging & Queues" },
            { value: "ai_ml", label: "AI/ML" }
          ]
        },
        {
          id: "deploymentModel",
          section: "requirements",
          type: "select",
          label: "Deployment Model",
          required: true,
          options: [
            { value: "saas", label: "SaaS - Fully managed cloud service" },
            { value: "self_hosted", label: "Self-hosted - On your infrastructure" },
            { value: "hybrid", label: "Hybrid - Combination of both" }
          ]
        },
        {
          id: "integrationNeeds",
          section: "requirements",
          type: "checkbox",
          label: "Integration Requirements",
          options: [
            { value: "cicd", label: "CI/CD pipelines" },
            { value: "monitoring", label: "Monitoring & logging" },
            { value: "auth", label: "Authentication & SSO" },
            { value: "api", label: "REST/GraphQL APIs" },
            { value: "storage", label: "Cloud storage" },
            { value: "messaging", label: "Message queues" }
          ]
        },
        {
          id: "complianceRequirements",
          section: "requirements",
          type: "checkbox",
          label: "Compliance Requirements",
          options: [
            { value: "gdpr", label: "GDPR" },
            { value: "hipaa", label: "HIPAA" },
            { value: "soc2", label: "SOC 2" },
            { value: "iso27001", label: "ISO 27001" },
            { value: "pci", label: "PCI-DSS" }
          ]
        },
        {
          id: "dataVolume",
          section: "requirements",
          type: "select",
          label: "Expected Data Volume",
          options: [
            { value: "small", label: "Small (< 1TB)" },
            { value: "medium", label: "Medium (1-10TB)" },
            { value: "large", label: "Large (10-100TB)" },
            { value: "massive", label: "Massive (> 100TB)" }
          ]
        },
        {
          id: "evaluationCriteria",
          section: "evaluation",
          type: "checkbox",
          label: "Key Evaluation Criteria",
          required: true,
          options: [
            { value: "performance", label: "Performance & scalability" },
            { value: "cost", label: "Total cost of ownership" },
            { value: "security", label: "Security features" },
            { value: "community", label: "Community & support" },
            { value: "ease_of_use", label: "Ease of use" },
            { value: "vendor_lock", label: "Vendor lock-in risk" }
          ]
        },
        {
          id: "additionalContext",
          section: "evaluation",
          type: "textarea",
          label: "Additional Context",
          placeholder: "Specific use cases, constraints, or requirements...",
          rows: 4
        },
        {
          id: "isConfidential",
          section: "basics",
          type: "checkbox",
          label: "Mark as Confidential",
          options: [{ value: "true", label: "This report contains sensitive information" }]
        }
      ]
    },
    system_prompt: "Generate a comprehensive technology evaluation report analyzing the selected technology, its features, strengths, weaknesses, integration capabilities, compliance considerations, and total cost of ownership. Include vendor comparison, implementation roadmap, and risk assessment.",
    is_active: true,
    is_published: true
  },
  {
    name: "Vendor Assessment - Comprehensive",
    slug: "vendor-assessment-comprehensive",
    description: "Evaluate vendors with detailed analysis of capabilities, pricing, support, and risk factors",
    wizard_type: "vendor",
    practice_area: null,
    technology: null,
    form_schema: {
      sections: [
        {
          id: "basics",
          title: "Vendor Details",
          description: "Basic information about the vendor"
        },
        {
          id: "evaluation",
          title: "Evaluation Criteria",
          description: "What matters most in your vendor selection?"
        }
      ],
      fields: [
        {
          id: "reportName",
          section: "basics",
          type: "text",
          label: "Report Name",
          placeholder: "e.g., Cloud Provider Evaluation Q1 2024",
          required: true
        },
        {
          id: "vendorName",
          section: "basics",
          type: "text",
          label: "Vendor Name",
          placeholder: "e.g., AWS, Microsoft, Datadog",
          required: true
        },
        {
          id: "vendorCategory",
          section: "basics",
          type: "select",
          label: "Vendor Category",
          required: true,
          options: [
            { value: "cloud", label: "Cloud Infrastructure" },
            { value: "saas", label: "SaaS Application" },
            { value: "security", label: "Security" },
            { value: "devops", label: "DevOps Tools" },
            { value: "consulting", label: "Consulting Services" }
          ]
        },
        {
          id: "evaluationCriteria",
          section: "evaluation",
          type: "checkbox",
          label: "Evaluation Criteria",
          required: true,
          options: [
            { value: "pricing", label: "Pricing & cost structure" },
            { value: "features", label: "Feature set" },
            { value: "support", label: "Support & SLA" },
            { value: "reliability", label: "Reliability & uptime" },
            { value: "security", label: "Security posture" },
            { value: "scalability", label: "Scalability" }
          ]
        },
        {
          id: "contractDuration",
          section: "evaluation",
          type: "select",
          label: "Expected Contract Duration",
          options: [
            { value: "monthly", label: "Monthly" },
            { value: "annual", label: "Annual" },
            { value: "multi_year", label: "Multi-year" }
          ]
        },
        {
          id: "additionalContext",
          section: "evaluation",
          type: "textarea",
          label: "Additional Context",
          placeholder: "Specific requirements or concerns...",
          rows: 4
        },
        {
          id: "isConfidential",
          section: "basics",
          type: "checkbox",
          label: "Mark as Confidential",
          options: [{ value: "true", label: "This report contains sensitive information" }]
        }
      ]
    },
    system_prompt: "Generate a comprehensive vendor assessment report analyzing vendor capabilities, pricing models, support quality, reliability track record, security posture, and overall value proposition. Include risk analysis and recommendations.",
    is_active: true,
    is_published: true
  },
  {
    name: "Agile & Scrum Adoption",
    slug: "agile-scrum-adoption",
    description: "Specialized wizard for Agile transformation with sprint planning, team structure, and training roadmap",
    wizard_type: "practice",
    practice_area: "agile",
    technology: null,
    form_schema: {
      sections: [
        {
          id: "basics",
          title: "Organization Context",
          description: "Tell us about your organization and current state"
        },
        {
          id: "agile",
          title: "Agile Configuration",
          description: "Define your Agile implementation approach"
        },
        {
          id: "deliverables",
          title: "Report Deliverables",
          description: "What would you like included in the report?"
        }
      ],
      fields: [
        {
          id: "reportName",
          section: "basics",
          type: "text",
          label: "Report Name",
          placeholder: "e.g., Agile Transformation Roadmap 2024",
          required: true
        },
        {
          id: "organizationSize",
          section: "basics",
          type: "select",
          label: "Organization Size",
          required: true,
          options: [
            { value: "startup", label: "Startup (1-50)" },
            { value: "mid_market", label: "Mid-Market (51-500)" },
            { value: "enterprise", label: "Enterprise (500+)" }
          ]
        },
        {
          id: "currentMethodology",
          section: "basics",
          type: "text",
          label: "Current Methodology",
          placeholder: "e.g., Waterfall, Ad-hoc",
          required: true
        },
        {
          id: "maturityLevel",
          section: "basics",
          type: "select",
          label: "Agile Maturity",
          required: true,
          options: [
            { value: "exploring", label: "Exploring - Just starting to learn" },
            { value: "adopting", label: "Adopting - Piloting with teams" },
            { value: "scaling", label: "Scaling - Expanding across org" },
            { value: "optimizing", label: "Optimizing - Continuous improvement" }
          ]
        },
        {
          id: "teamCount",
          section: "agile",
          type: "number",
          label: "Number of Teams",
          min: 1,
          max: 100,
          required: true
        },
        {
          id: "averageTeamSize",
          section: "agile",
          type: "number",
          label: "Average Team Size",
          min: 3,
          max: 15,
          required: true
        },
        {
          id: "sprintDuration",
          section: "agile",
          type: "select",
          label: "Sprint Duration",
          required: true,
          options: [
            { value: "1_week", label: "1 Week" },
            { value: "2_weeks", label: "2 Weeks" },
            { value: "3_weeks", label: "3 Weeks" },
            { value: "4_weeks", label: "4 Weeks" }
          ]
        },
        {
          id: "scrumRoles",
          section: "agile",
          type: "checkbox",
          label: "Scrum Roles to Implement",
          required: true,
          options: [
            { value: "scrum_master", label: "Scrum Master" },
            { value: "product_owner", label: "Product Owner" },
            { value: "dev_team", label: "Development Team" },
            { value: "agile_coach", label: "Agile Coach" }
          ]
        },
        {
          id: "primaryChallenges",
          section: "agile",
          type: "checkbox",
          label: "Primary Challenges",
          required: true,
          options: [
            { value: "culture", label: "Cultural resistance" },
            { value: "adoption", label: "Team adoption" },
            { value: "scaling", label: "Scaling challenges" },
            { value: "tools", label: "Tool integration" },
            { value: "training", label: "Training needs" }
          ]
        },
        {
          id: "includeGanttChart",
          section: "deliverables",
          type: "checkbox",
          label: "Include Gantt Chart",
          options: [{ value: "true", label: "Include transformation timeline visualization" }]
        },
        {
          id: "includeSprintPlan",
          section: "deliverables",
          type: "checkbox",
          label: "Include Sprint Planning Template",
          options: [{ value: "true", label: "Include sprint planning framework" }]
        },
        {
          id: "includeTrainingPlan",
          section: "deliverables",
          type: "checkbox",
          label: "Include Training Plan",
          options: [{ value: "true", label: "Include team training roadmap" }]
        },
        {
          id: "additionalContext",
          section: "agile",
          type: "textarea",
          label: "Additional Context",
          placeholder: "Any specific goals, constraints, or requirements...",
          rows: 4
        },
        {
          id: "isConfidential",
          section: "basics",
          type: "checkbox",
          label: "Mark as Confidential",
          options: [{ value: "true", label: "This report contains sensitive information" }]
        }
      ]
    },
    system_prompt: "Generate a comprehensive Agile adoption strategy report including transformation roadmap, sprint structure, team composition, role definitions, training plan, and change management approach. Include Gantt chart for implementation phases and sprint planning templates if requested.",
    is_active: true,
    is_published: true
  },
  CLOUD_REPATRIATION_WIZARD
];
