-- Update Cloud Repatriation Planner wizard with complete form schema
UPDATE custom_wizards
SET 
  form_schema = '{
    "steps": [
      {
        "id": "overview",
        "title": "Overview",
        "description": "High‑level goals and scope",
        "fields": [
          {"id": "project-name", "label": "Project name", "type": "text", "required": true, "placeholder": "e.g. AWS → Colo Migration Q1 2025"},
          {"id": "executive-sponsor", "label": "Executive sponsor", "type": "text", "required": true},
          {"id": "target-date", "label": "Target completion date", "type": "date", "required": true},
          {"id": "primary-drivers", "label": "Primary drivers", "type": "checkbox", "options": ["Cost reduction", "Data sovereignty", "Performance", "Compliance", "Vendor lock‑in", "Other"], "required": true},
          {"id": "success-criteria", "label": "Success criteria", "type": "textarea", "placeholder": "What defines a successful migration?"}
        ]
      },
      {
        "id": "current-cloud",
        "title": "Current Cloud Environment",
        "description": "Existing workloads & costs",
        "fields": [
          {"id": "current-provider", "label": "Current provider(s)", "type": "select", "options": ["AWS", "Azure", "GCP", "Multiple", "Other"], "required": true},
          {"id": "monthly-spend", "label": "Approx monthly cloud spend (USD)", "type": "number", "required": true, "min": 0},
          {"id": "workload-breakdown", "label": "Workload breakdown", "type": "textarea", "placeholder": "Describe major apps or services"},
          {"id": "data-egress-gb", "label": "Monthly data egress (GB)", "type": "number", "min": 0},
          {"id": "compute-instances", "label": "Number of compute instances", "type": "number", "min": 0},
          {"id": "storage-tb", "label": "Total storage (TB)", "type": "number", "min": 0}
        ]
      },
      {
        "id": "target-platform",
        "title": "Target Platform",
        "description": "Where you plan to move",
        "fields": [
          {"id": "target-model", "label": "Target model", "type": "select", "options": ["On‑premises", "Colocation", "Private cloud", "Hybrid", "Other"], "required": true},
          {"id": "colo-provider", "label": "Colocation provider (if applicable)", "type": "text"},
          {"id": "owned-hw", "label": "Will you own hardware?", "type": "select", "options": ["Yes", "No", "Leasing"], "required": true},
          {"id": "initial-capacity", "label": "Initial capacity plan", "type": "textarea", "placeholder": "CPUs, RAM, storage estimates"}
        ]
      },
      {
        "id": "financial",
        "title": "Financial Modeling",
        "description": "Capex, opex, ROI",
        "fields": [
          {"id": "capex-budget", "label": "Capital budget available (USD)", "type": "number", "min": 0},
          {"id": "opex-target", "label": "Target monthly opex (USD)", "type": "number", "min": 0},
          {"id": "payback-period", "label": "Desired payback period (months)", "type": "number", "min": 1},
          {"id": "hw-refresh-cycle", "label": "Hardware refresh cycle (years)", "type": "number", "min": 1, "max": 10},
          {"id": "discount-rate", "label": "Discount rate (%)", "type": "number", "min": 0, "max": 100}
        ]
      },
      {
        "id": "migration-approach",
        "title": "Migration Approach",
        "description": "Timeline & phasing",
        "fields": [
          {"id": "approach", "label": "Migration approach", "type": "select", "options": ["Big bang", "Phased", "Pilot + rollout"], "required": true},
          {"id": "duration-months", "label": "Est migration duration (months)", "type": "number", "min": 1},
          {"id": "parallel-run", "label": "Parallel-run period (weeks)", "type": "number", "min": 0},
          {"id": "cutover-window", "label": "Cutover window strategy", "type": "textarea"}
        ]
      },
      {
        "id": "technical-readiness",
        "title": "Technical Readiness",
        "description": "Skills & architecture",
        "fields": [
          {"id": "team-experience", "label": "Team on‑prem experience level", "type": "select", "options": ["High", "Medium", "Low", "None"], "required": true},
          {"id": "needed-skills", "label": "Skill gaps to address", "type": "checkbox", "options": ["Bare metal", "Networking", "Storage", "Virtualization", "Monitoring", "Security"]},
          {"id": "automation-tools", "label": "Automation / IaC tools", "type": "text", "placeholder": "Terraform, Ansible, etc."},
          {"id": "refactor-needed", "label": "Applications requiring refactor", "type": "textarea"}
        ]
      },
      {
        "id": "risks",
        "title": "Risks & Mitigations",
        "description": "Potential blockers",
        "fields": [
          {"id": "key-risks", "label": "Key risks", "type": "checkbox", "options": ["Downtime", "Data loss", "Cost overrun", "Timeline slip", "Performance regression", "Compliance"]},
          {"id": "vendor-contracts", "label": "Existing cloud contract terms", "type": "textarea", "placeholder": "Commitments, penalties, etc."},
          {"id": "mitigation-plan", "label": "Mitigation strategies", "type": "textarea"}
        ]
      },
      {
        "id": "compliance",
        "title": "Compliance & Governance",
        "description": "Regulatory & audit",
        "fields": [
          {"id": "compliance-reqs", "label": "Compliance requirements", "type": "checkbox", "options": ["SOC 2", "ISO 27001", "HIPAA", "PCI DSS", "GDPR", "FedRAMP", "None"]},
          {"id": "audit-frequency", "label": "Audit frequency", "type": "select", "options": ["Annual", "Semi‑annual", "Quarterly", "As needed"]},
          {"id": "data-residency", "label": "Data residency constraints", "type": "textarea"}
        ]
      },
      {
        "id": "support-evidence",
        "title": "Supporting Evidence",
        "description": "Documents & references",
        "fields": [
          {"id": "bill-analysis", "label": "Cloud bill analysis", "type": "textarea", "placeholder": "Upload or describe cost breakdown"},
          {"id": "capacity-plan-doc", "label": "Capacity planning doc", "type": "textarea"},
          {"id": "vendor-quotes", "label": "Vendor quotes / RFPs", "type": "textarea"}
        ]
      },
      {
        "id": "deliverables",
        "title": "Report Deliverables",
        "description": "What to include",
        "fields": [
          {"id": "requested-sections", "label": "Include in report", "type": "checkbox", "options": ["Cost comparison (TCO)", "Migration roadmap (Gantt)", "Skills assessment radar", "Risk matrix", "Executive summary", "Detailed financials"]},
          {"id": "confidential", "label": "Mark as confidential?", "type": "checkbox", "options": ["Yes"]}
        ]
      }
    ]
  }'::jsonb,
  system_prompt = 'Generate a **Cloud Repatriation Planning Report** based on the provided form data. Structure the report as follows:

# Executive Summary
• Project: {{project-name}}
• Sponsor: {{executive-sponsor}}
• Target date: {{target-date}}
• Primary drivers: {{primary-drivers}}
• Success criteria: {{success-criteria}}

# 1. Current Cloud Environment
• Provider(s): {{current-provider}}
• Monthly spend: ${{monthly-spend}}
• Workloads: {{workload-breakdown}}
• Data egress: {{data-egress-gb}} GB/month
• Compute instances: {{compute-instances}}
• Storage: {{storage-tb}} TB

# 2. Target Platform
• Model: {{target-model}}
• Colo provider: {{colo-provider}}
• Owned hardware: {{owned-hw}}
• Initial capacity plan: {{initial-capacity}}

# 3. Financial Analysis
Provide a **Total Cost of Ownership (TCO)** comparison:
• Capex budget: ${{capex-budget}}
• Target monthly opex: ${{opex-target}}
• Payback period: {{payback-period}} months
• HW refresh cycle: {{hw-refresh-cycle}} years
• Discount rate: {{discount-rate}}%

**Use a cost-breakdown-card** visualization showing:
- Year 0 capex (hardware, network, facilities)
- Ongoing opex (power, cooling, staff, licensing)
- Cloud costs for comparison
- Break‑even month

# 4. Migration Roadmap
• Approach: {{approach}}
• Duration: {{duration-months}} months
• Parallel run: {{parallel-run}} weeks
• Cutover strategy: {{cutover-window}}

**Include a gantt-chart** component with phases:
1. Planning & procurement
2. Build & configure
3. Testing & validation
4. Pilot migration
5. Full cutover
6. Decommission cloud

# 5. Technical Readiness
• Team experience: {{team-experience}}
• Skill gaps: {{needed-skills}}
• Automation tools: {{automation-tools}}
• Refactor needs: {{refactor-needed}}

**Use a skills-radar-card** showing proficiency in:
- Bare metal / virtualization
- Networking & security
- Storage & backup
- Monitoring / observability
- IaC & automation
- Disaster recovery

# 6. Risks & Mitigations
• Key risks: {{key-risks}}
• Vendor contracts: {{vendor-contracts}}
• Mitigation plan: {{mitigation-plan}}

**Provide a risk matrix** (likelihood × impact) for each risk.

# 7. Compliance & Governance
• Requirements: {{compliance-reqs}}
• Audit frequency: {{audit-frequency}}
• Data residency: {{data-residency}}

# 8. Supporting Evidence
• Bill analysis: {{bill-analysis}}
• Capacity doc: {{capacity-plan-doc}}
• Vendor quotes: {{vendor-quotes}}

**Use a supporting-evidence-card** to display references.

# 9. Recommendations
Provide clear, prioritized recommendations on:
- Whether to proceed with repatriation
- Phasing strategy
- Cost optimization opportunities
- Risk mitigation priorities

**Include an analytics-snapshot** component with key metrics:
- Projected 3‑year savings
- Payback period
- Risk score
- Readiness score

# Report Settings
• Requested sections: {{requested-sections}}
• Confidential: {{confidential}}

Use professional, data‑driven language. Highlight financial trade‑offs and provide actionable next steps.'
WHERE slug = 'cloud-repatriation-planner';