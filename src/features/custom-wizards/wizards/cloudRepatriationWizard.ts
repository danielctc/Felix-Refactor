export const CLOUD_REPATRIATION_WIZARD = {
  name: "Cloud Repatriation Planner",
  description: "Plan and cost a move from public cloud to on‑prem, colo, or private options.",
  slug: "cloud-repatriation-planner",
  wizard_type: "practice",
  practice_area: "Cloud Strategy",
  form_schema: {
    steps: [
      {
        id: "overview",
        title: "Overview",
        description: "High‑level goals and scope",
        fields: [
          {
            id: "project-name",
            label: "Project name",
            type: "text",
            required: true,
            placeholder: "e.g. AWS → Colo Migration Q1 2025"
          },
          {
            id: "executive-sponsor",
            label: "Executive sponsor",
            type: "text",
            required: true
          },
          {
            id: "target-date",
            label: "Target completion date",
            type: "date",
            required: true
          },
          {
            id: "primary-drivers",
            label: "Primary drivers",
            type: "checkbox",
            options: ["Cost reduction", "Data sovereignty", "Performance", "Compliance", "Vendor lock‑in", "Other"],
            required: true
          },
          {
            id: "success-criteria",
            label: "Success criteria",
            type: "textarea",
            placeholder: "What defines a successful migration?"
          }
        ]
      },
      {
        id: "current-cloud",
        title: "Current Cloud Environment",
        description: "Details about existing cloud setup",
        fields: [
          {
            id: "current-provider",
            label: "Current cloud provider(s)",
            type: "checkbox",
            options: ["AWS", "Azure", "GCP", "Oracle Cloud", "Other"],
            required: true
          },
          {
            id: "cloud-monthly-spend",
            label: "Monthly cloud spend (£)",
            type: "number",
            required: true,
            placeholder: "150000"
          },
          {
            id: "egress-monthly-gb",
            label: "Monthly data egress (GB)",
            type: "number",
            required: true,
            placeholder: "10000"
          },
          {
            id: "egress-rate-per-gb",
            label: "Egress rate per GB (£)",
            type: "number",
            required: true,
            placeholder: "0.09"
          },
          {
            id: "termination-fee",
            label: "Early termination fee (£)",
            type: "number",
            placeholder: "50000"
          },
          {
            id: "compute-workloads",
            label: "Key compute workloads",
            type: "textarea",
            placeholder: "List major applications, VMs, containers..."
          },
          {
            id: "storage-tb",
            label: "Total storage (TB)",
            type: "number",
            required: true
          },
          {
            id: "database-engines",
            label: "Database engines in use",
            type: "text",
            placeholder: "PostgreSQL, MySQL, DynamoDB..."
          }
        ]
      },
      {
        id: "target-platform",
        title: "Target Platform",
        description: "Where you're moving to",
        fields: [
          {
            id: "target-type",
            label: "Target platform type",
            type: "select",
            options: [
              { value: "onprem", label: "On-premises Data Centre" },
              { value: "colocation", label: "Colocation" },
              { value: "private_cloud", label: "Private Cloud" },
              { value: "hybrid", label: "Hybrid (Cloud + On-prem)" },
              { value: "edge", label: "Edge Computing" },
              { value: "multi_cloud", label: "Multi-Cloud" },
              { value: "sovereign_cloud", label: "Sovereign Cloud" },
              { value: "other", label: "Other (specify)" }
            ],
            required: true
          },
          {
            id: "onprem-capex",
            label: "Estimated CAPEX (£)",
            type: "number",
            required: true,
            placeholder: "1200000"
          },
          {
            id: "onprem-opex-monthly",
            label: "Estimated monthly OPEX (£)",
            type: "number",
            required: true,
            placeholder: "60000"
          },
          {
            id: "infrastructure-details",
            label: "Infrastructure details",
            type: "textarea",
            placeholder: "Servers, networking, storage, redundancy..."
          },
          {
            id: "data-center-location",
            label: "Data center location(s)",
            type: "text"
          }
        ]
      },
      {
        id: "financial",
        title: "Financial Analysis",
        description: "TCO and payback period",
        fields: [
          {
            id: "horizon-years",
            label: "Analysis horizon (years)",
            type: "number",
            required: true,
            placeholder: "5",
            default: 5
          },
          {
            id: "currency",
            label: "Currency",
            type: "select",
            options: ["GBP", "USD", "EUR"],
            required: true,
            default: "GBP"
          },
          {
            id: "discount-rate",
            label: "Discount rate (%)",
            type: "number",
            placeholder: "8"
          },
          {
            id: "show-cost-breakdown",
            label: "Include cost breakdown visualization",
            type: "checkbox",
            options: ["Yes"],
            default: true
          }
        ]
      },
      {
        id: "migration-approach",
        title: "Migration Approach",
        description: "Strategy and timeline",
        fields: [
          {
            id: "migration-strategy",
            label: "Migration strategy",
            type: "select",
            options: [
              { value: "lift_shift", label: "Lift and Shift" },
              { value: "refactor", label: "Refactor" },
              { value: "replatform", label: "Re-platform" },
              { value: "phased_hybrid", label: "Phased Hybrid" },
              { value: "greenfield", label: "Greenfield" },
              { value: "containerization", label: "Containerization" },
              { value: "serverless", label: "Serverless Migration" },
              { value: "strangler_fig", label: "Strangler Fig Pattern" },
              { value: "other", label: "Other (specify)" }
            ],
            required: true
          },
          {
            id: "migration-duration-months",
            label: "Expected migration duration (months)",
            type: "number",
            required: true,
            placeholder: "12"
          },
          {
            id: "show-timeline",
            label: "Include Gantt timeline",
            type: "checkbox",
            options: ["Yes"],
            default: true
          },
          {
            id: "migration-phases",
            label: "Migration phases",
            type: "textarea",
            placeholder: "Phase 1: Planning\nPhase 2: Pilot\nPhase 3: Production..."
          }
        ]
      },
      {
        id: "technical-readiness",
        title: "Technical Readiness",
        description: "Skills and technology gaps",
        fields: [
          {
            id: "team-infra-ops",
            label: "Infrastructure/Operations team readiness (1-10)",
            type: "number",
            placeholder: "7",
            min: 1,
            max: 10
          },
          {
            id: "team-networking",
            label: "Networking team readiness (1-10)",
            type: "number",
            placeholder: "8",
            min: 1,
            max: 10
          },
          {
            id: "team-security",
            label: "Security team readiness (1-10)",
            type: "number",
            placeholder: "6",
            min: 1,
            max: 10
          },
          {
            id: "team-app-dev",
            label: "Application development team readiness (1-10)",
            type: "number",
            placeholder: "5",
            min: 1,
            max: 10
          },
          {
            id: "include-assessment",
            label: "Include skills radar visualization",
            type: "checkbox",
            options: ["Yes"],
            default: true
          },
          {
            id: "training-needs",
            label: "Key training needs",
            type: "textarea",
            placeholder: "Kubernetes, on‑prem networking, disaster recovery..."
          }
        ]
      },
      {
        id: "risks",
        title: "Risks & Dependencies",
        description: "What could go wrong",
        fields: [
          {
            id: "key-risks",
            label: "Key risks",
            type: "textarea",
            required: true,
            placeholder: "1. Contract lock‑in until Q2 2025\n2. Data migration complexity..."
          },
          {
            id: "dependencies",
            label: "Critical dependencies",
            type: "textarea",
            placeholder: "Vendor contracts, facility readiness, team availability..."
          },
          {
            id: "mitigation-strategies",
            label: "Mitigation strategies",
            type: "textarea",
            placeholder: "Phased rollback plan, parallel run period..."
          }
        ]
      },
      {
        id: "compliance",
        title: "Compliance & Security",
        description: "Regulatory and security requirements",
        fields: [
          {
            id: "compliance-frameworks",
            label: "Compliance frameworks",
            type: "checkbox",
            options: ["GDPR", "ISO 27001", "SOC 2", "HIPAA", "PCI DSS", "Other"],
            required: false
          },
          {
            id: "data-residency",
            label: "Data residency requirements",
            type: "text",
            placeholder: "UK only, EU only, etc."
          },
          {
            id: "security-controls",
            label: "Key security controls",
            type: "textarea",
            placeholder: "Encryption at rest, network segmentation, SIEM..."
          }
        ]
      },
      {
        id: "supporting-evidence",
        title: "Supporting Evidence",
        description: "Reference materials and benchmarks",
        fields: [
          {
            id: "case-studies",
            label: "Relevant case studies",
            type: "textarea",
            placeholder: "Links or summaries of similar migrations..."
          },
          {
            id: "vendor-quotes",
            label: "Vendor quotes/proposals",
            type: "textarea",
            placeholder: "Hardware quotes, colo pricing..."
          },
          {
            id: "include-evidence-card",
            label: "Include supporting evidence visualization",
            type: "checkbox",
            options: ["Yes"],
            default: true
          }
        ]
      },
      {
        id: "recommendations",
        title: "Recommendations & Next Steps",
        description: "Final guidance",
        fields: [
          {
            id: "recommendation-summary",
            label: "Recommendation summary",
            type: "textarea",
            required: true,
            placeholder: "Based on analysis, we recommend..."
          },
          {
            id: "next-steps",
            label: "Immediate next steps",
            type: "textarea",
            required: true,
            placeholder: "1. Finalize vendor selection\n2. Secure budget approval..."
          },
          {
            id: "go-no-go-criteria",
            label: "Go/No‑Go criteria",
            type: "textarea",
            placeholder: "Proceed if payback < 18 months, ROI > 20%..."
          }
        ]
      }
    ],
    components: [
      {
        component_id: "report-summary-card",
        field_mapping: {
          title: "project-name",
          summary: "recommendation-summary",
          sentimentScore: "team-infra-ops"
        },
        display_order: 1
      },
      {
        component_id: "cost-breakdown-card",
        field_mapping: {
          currency: "currency",
          cloudTCO: "cloud-monthly-spend",
          targetTCO: "onprem-opex-monthly",
          totalSaving: "onprem-capex"
        },
        render_condition: "show-cost-breakdown === true",
        display_order: 2
      },
      {
        component_id: "gantt-chart",
        field_mapping: {
          phases: "migration-phases",
          duration: "migration-duration-months"
        },
        render_condition: "show-timeline === true",
        display_order: 3
      },
      {
        component_id: "skills-radar-card",
        field_mapping: {
          skills: [
            { name: "Infrastructure/Ops", fieldId: "team-infra-ops" },
            { name: "Networking", fieldId: "team-networking" },
            { name: "Security", fieldId: "team-security" },
            { name: "App Development", fieldId: "team-app-dev" }
          ]
        },
        render_condition: "include-assessment === true",
        display_order: 4
      },
      {
        component_id: "supporting-evidence-card",
        field_mapping: {
          title: "Supporting Evidence & References",
          items: [
            { label: "Case Studies", value: "case-studies" },
            { label: "Vendor Quotes", value: "vendor-quotes" }
          ]
        },
        render_condition: "include-evidence-card === true",
        display_order: 5
      },
      {
        component_id: "analytics-snapshot",
        field_mapping: {
          metrics: [
            { label: "Monthly Cloud Spend", value: "cloud-monthly-spend", format: "currency" },
            { label: "Target Monthly OPEX", value: "onprem-opex-monthly", format: "currency" },
            { label: "CAPEX Investment", value: "onprem-capex", format: "currency" },
            { label: "Migration Duration", value: "migration-duration-months", format: "months" }
          ]
        },
        display_order: 6
      }
    ]
  },
  system_prompt: `You are an expert cloud migration strategist. Generate a comprehensive Cloud Repatriation Planning Report based on the following parameters:

**Project Overview:**
- Project: {{project-name}}
- Executive Sponsor: {{executive-sponsor}}
- Target Date: {{target-date}}
- Primary Drivers: {{primary-drivers}}
- Success Criteria: {{success-criteria}}

**Current Cloud Environment:**
- Provider(s): {{current-provider}}
- Monthly Spend: £{{cloud-monthly-spend}}
- Monthly Egress: {{egress-monthly-gb}} GB @ £{{egress-rate-per-gb}}/GB
- Termination Fee: £{{termination-fee}}
- Storage: {{storage-tb}} TB
- Key Workloads: {{compute-workloads}}
- Databases: {{database-engines}}

**Target Platform:**
- Type: {{target-type}}
- CAPEX: £{{onprem-capex}}
- Monthly OPEX: £{{onprem-opex-monthly}}
- Infrastructure: {{infrastructure-details}}
- Location: {{data-center-location}}

**Financial Analysis:**
- Horizon: {{horizon-years}} years
- Currency: {{currency}}
- Discount Rate: {{discount-rate}}%

Calculate and present:
1. **Cloud TCO** = (Monthly Spend × Months) + (Egress GB × Rate × Months) + Termination Fee
2. **Target TCO** = (Monthly OPEX × Months) + CAPEX
3. **Total Savings** = Cloud TCO - Target TCO
4. **Monthly Savings** = Cloud Monthly Spend - Target Monthly OPEX
5. **Payback Period** = CAPEX / Monthly Savings (months)
6. **Break-even Analysis**: When does the migration become cost-positive?

**Migration Approach:**
- Strategy: {{migration-strategy}}
- Duration: {{migration-duration-months}} months
- Phases: {{migration-phases}}

**Technical Readiness:**
- Infrastructure/Ops: {{team-infra-ops}}/10
- Networking: {{team-networking}}/10
- Security: {{team-security}}/10
- App Development: {{team-app-dev}}/10
- Training Needs: {{training-needs}}

**Risks & Dependencies:**
- Key Risks: {{key-risks}}
- Dependencies: {{dependencies}}
- Mitigation: {{mitigation-strategies}}

**Compliance & Security:**
- Frameworks: {{compliance-frameworks}}
- Data Residency: {{data-residency}}
- Security Controls: {{security-controls}}

**Supporting Evidence:**
- Case Studies: {{case-studies}}
- Vendor Quotes: {{vendor-quotes}}

**Recommendations:**
- Summary: {{recommendation-summary}}
- Next Steps: {{next-steps}}
- Go/No-Go Criteria: {{go-no-go-criteria}}

Generate a detailed report with:
1. Executive Summary
2. Financial Analysis (with specific TCO calculations)
3. Migration Roadmap
4. Risk Assessment
5. Technical Readiness Analysis
6. Compliance & Security Review
7. Recommendations & Decision Framework
8. Appendix (supporting evidence)

Use clear headings, bullet points, and tables where appropriate. Provide specific, actionable guidance based on the data provided.`
};
