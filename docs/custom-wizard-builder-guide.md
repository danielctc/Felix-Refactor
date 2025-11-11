# Custom Wizard Builder Guide

Complete guide to building, customizing, and deploying custom wizards for report generation.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Custom Wizard Architecture](#custom-wizard-architecture)
3. [Creating Custom Wizards](#creating-custom-wizards)
4. [Assigning Wizards to Report Types](#assigning-wizards-to-report-types)
5. [Report Component Library](#report-component-library)
6. [Thesys Renderer Integration](#thesys-renderer-integration)
7. [Advanced Features](#advanced-features)
8. [Examples & Templates](#examples--templates)
9. [Best Practices](#best-practices)
10. [Troubleshooting](#troubleshooting)
11. [API Reference](#api-reference)

---

## Introduction

The custom wizard system allows you to create dynamic, multi-step forms that collect user input and generate tailored reports. Wizards can be:

- **AI-generated**: Use the Generate Wizard Dialog to create wizards from natural language descriptions
- **Manually created**: Build wizards from scratch with full control over fields, validation, and prompts
- **Assigned to report types**: Map wizards to specific technologies or practice areas
- **Enhanced with components**: Integrate rich UI components like Gantt charts, radar charts, and custom cards

### When to Use Custom Wizards

- **Specialized report types**: Create domain-specific forms (e.g., Agile rollout planning, security assessments)
- **Repeatable workflows**: Build templates that standardize data collection
- **Custom data visualization**: Integrate specialized charts and components
- **Technology-specific flows**: Tailor forms based on selected technologies or frameworks

---

## Custom Wizard Architecture

### Database Schema

The custom wizard system uses three main tables:

#### 1. `custom_wizards`
Stores wizard definitions and configurations.

```sql
CREATE TABLE custom_wizards (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  slug TEXT UNIQUE,
  wizard_type TEXT NOT NULL,  -- 'technology', 'practice', 'vendor', etc.
  form_schema JSONB NOT NULL,
  system_prompt TEXT,
  practice_area TEXT,
  technology TEXT,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

**Key Fields:**
- `form_schema`: JSON schema defining form fields, validation, and sections
- `system_prompt`: Instructions for the AI when generating reports from this wizard
- `wizard_type`: Category of wizard (must match report types)
- `practice_area` / `technology`: Used for automatic wizard assignment

#### 2. `wizard_components`
Links wizards to specific UI components.

```sql
CREATE TABLE wizard_components (
  id UUID PRIMARY KEY,
  wizard_id UUID REFERENCES custom_wizards,
  component_id TEXT NOT NULL,  -- References component_library
  field_mapping JSONB,          -- Maps form fields to component props
  render_condition TEXT,        -- When to show this component
  display_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

**Key Fields:**
- `field_mapping`: Maps wizard form fields to component properties
- `render_condition`: Conditional logic for component display
- `display_order`: Order in which components appear in the report

#### 3. `report_type_wizards`
Assigns wizards to report types with priority.

```sql
CREATE TABLE report_type_wizards (
  id UUID PRIMARY KEY,
  report_type_id UUID REFERENCES report_types,
  wizard_id UUID REFERENCES custom_wizards,
  priority INTEGER DEFAULT 0,   -- Higher = selected first
  technology TEXT,               -- Optional: specific technology
  practice_area TEXT,            -- Optional: specific practice area
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Wizard Lifecycle

```mermaid
graph TD
    A[Create Wizard] -->|AI Generation| B[Generate Wizard Dialog]
    A -->|Manual| C[Edit Wizard Dialog]
    B --> D[Define Form Schema]
    C --> D
    D --> E[Configure System Prompt]
    E --> F[Add Components - Optional]
    F --> G[Assign to Report Type]
    G --> H[Set Priority/Conditions]
    H --> I{User Selects Report Type}
    I --> J[Wizard Selected by Priority]
    J --> K[User Fills Form]
    K --> L[Generate Report via Thesys]
```

---

## Creating Custom Wizards

### Method 1: AI-Generated Wizards

Use the **Generate Wizard Dialog** to create wizards from natural language descriptions.

**Steps:**
1. Navigate to Admin → Custom Wizards
2. Click "Generate New Wizard"
3. Provide:
   - **Name**: Descriptive wizard name
   - **Description**: What the wizard does
   - **Wizard Type**: technology, practice, vendor, comparison, agile
   - **Requirements**: Detailed description of what data to collect
4. Click "Generate" - AI will create the form schema and system prompt
5. Review and edit the generated wizard

**Example Prompt:**
```
Name: Cloud Migration Assessment
Type: technology
Requirements: Collect current infrastructure details (on-prem servers, 
cloud providers used), migration timeline (start date, target completion), 
workloads to migrate (databases, applications, storage), compliance 
requirements (GDPR, HIPAA, SOC2), budget constraints, and success metrics.
```

### Method 2: Manual Wizard Creation

Build wizards from scratch with full control.

**Form Schema Structure:**
```json
{
  "sections": [
    {
      "id": "project-details",
      "title": "Project Details",
      "description": "Basic information about your project",
      "fields": [
        {
          "id": "project-name",
          "label": "Project Name",
          "type": "text",
          "required": true,
          "placeholder": "Enter project name",
          "description": "The name of your project or initiative"
        },
        {
          "id": "start-date",
          "label": "Start Date",
          "type": "date",
          "required": true
        },
        {
          "id": "team-size",
          "label": "Team Size",
          "type": "select",
          "required": true,
          "options": [
            { "value": "1-5", "label": "1-5 people" },
            { "value": "6-20", "label": "6-20 people" },
            { "value": "21-50", "label": "21-50 people" },
            { "value": "50+", "label": "50+ people" }
          ]
        }
      ]
    },
    {
      "id": "technical-details",
      "title": "Technical Details",
      "fields": [
        {
          "id": "technologies",
          "label": "Technologies",
          "type": "multiselect",
          "required": true,
          "options": [
            { "value": "react", "label": "React" },
            { "value": "vue", "label": "Vue" },
            { "value": "angular", "label": "Angular" }
          ]
        },
        {
          "id": "description",
          "label": "Technical Description",
          "type": "textarea",
          "required": false,
          "rows": 5,
          "placeholder": "Describe your technical approach..."
        }
      ]
    }
  ]
}
```

**Field Types:**
- `text`: Single-line text input
- `textarea`: Multi-line text input
- `select`: Dropdown selection
- `multiselect`: Multiple selection
- `date`: Date picker
- `number`: Numeric input
- `checkbox`: Boolean checkbox
- `radio`: Radio button group

**System Prompt Template:**
```
You are generating a [REPORT TYPE] report for [DOMAIN/TECHNOLOGY].

Context from the wizard:
- Project Name: {project-name}
- Start Date: {start-date}
- Team Size: {team-size}
- Technologies: {technologies}
- Description: {description}

Instructions:
1. Analyze the provided context
2. Research industry best practices for {technologies}
3. Generate a comprehensive report including:
   - Executive summary
   - Current state analysis
   - Recommendations
   - Implementation timeline
   - Risk assessment

Focus on actionable insights and data-driven recommendations.
```

**Creating via UI:**
1. Admin → Custom Wizards → "Create Wizard"
2. Fill in basic details (name, description, type)
3. Edit the form schema JSON
4. Write the system prompt with field placeholders
5. Save and test

---

## Assigning Wizards to Report Types

### Priority System

Multiple wizards can be assigned to a single report type. Selection priority:

1. **Highest priority value** (`priority` field)
2. **Technology/practice match** (if specified)
3. **Default wizard** (`is_default = true`)
4. **Most recently created**

### Assignment via UI

1. Navigate to Admin → Report Type Wizards
2. Select a Report Type
3. Click "Assign Wizard"
4. Choose wizard and set:
   - **Priority**: Higher numbers = higher priority
   - **Technology**: Optional technology filter
   - **Practice Area**: Optional practice filter
   - **Is Default**: Use if no other matches

### Technology-Specific Assignment

**Example:** Assign different wizards based on selected technology

```sql
-- Agile wizard for JIRA projects
INSERT INTO report_type_wizards 
  (report_type_id, wizard_id, technology, priority)
VALUES 
  ('agile-report-type-id', 'jira-wizard-id', 'JIRA', 100);

-- Agile wizard for Azure DevOps projects
INSERT INTO report_type_wizards 
  (report_type_id, wizard_id, technology, priority)
VALUES 
  ('agile-report-type-id', 'azure-wizard-id', 'Azure DevOps', 100);

-- Default agile wizard (no technology specified)
INSERT INTO report_type_wizards 
  (report_type_id, wizard_id, is_default, priority)
VALUES 
  ('agile-report-type-id', 'default-agile-wizard-id', true, 50);
```

---

## Report Component Library

### C1 Components
From `src/features/dashboards/c1/`

#### DemoAvailabilityCard
Displays demo or trial availability information.

```tsx
<DemoAvailabilityCard
  demoUrl="https://example.com/demo"
  trialInfo="14-day free trial"
  demoType="interactive"
/>
```

#### PartnersCard
Lists relevant partners or vendors.

```tsx
<PartnersCard
  partners={[
    { name: "Vendor A", logo: "url", website: "url", tier: "gold" },
    { name: "Vendor B", logo: "url", website: "url", tier: "silver" }
  ]}
/>
```

#### ReportSummaryCard
Key findings and executive summary.

```tsx
<ReportSummaryCard
  summary="Executive summary text..."
  keyPoints={["Point 1", "Point 2", "Point 3"]}
/>
```

#### SecurityResponseCard
Security posture and recommendations.

```tsx
<SecurityResponseCard
  overallScore={85}
  vulnerabilities={["CVE-2024-1234"]}
  recommendations={["Update to latest version", "Enable MFA"]}
/>
```

#### SentimentQuotesCard
User sentiment and quotes from research.

```tsx
<SentimentQuotesCard
  sentiment="positive"
  quotes={[
    { text: "Great product", author: "User 1", source: "Review" },
    { text: "Easy to use", author: "User 2", source: "Interview" }
  ]}
/>
```

#### SkillsRadarCard
Radar chart showing skill levels or capabilities.

```tsx
<SkillsRadarCard
  skills={[
    { name: "Performance", value: 85 },
    { name: "Security", value: 90 },
    { name: "Scalability", value: 75 },
    { name: "Cost", value: 70 },
    { name: "Support", value: 80 }
  ]}
/>
```

#### CostBreakdownCard
Cost analysis and breakdown.

```tsx
<CostBreakdownCard
  totalCost={120000}
  breakdown={[
    { category: "Licenses", amount: 50000 },
    { category: "Implementation", amount: 40000 },
    { category: "Training", amount: 20000 },
    { category: "Support", amount: 10000 }
  ]}
  currency="USD"
  period="annual"
/>
```

### Visualization Components

#### GanttChart / InteractiveGanttChart
Timeline visualization for project planning.

```tsx
<InteractiveGanttChart
  tasks={[
    {
      id: "1",
      name: "Phase 1: Planning",
      start: "2024-01-01",
      end: "2024-02-01",
      progress: 100,
      dependencies: []
    },
    {
      id: "2",
      name: "Phase 2: Development",
      start: "2024-02-01",
      end: "2024-05-01",
      progress: 60,
      dependencies: ["1"]
    }
  ]}
  milestones={[
    { id: "m1", name: "MVP Launch", date: "2024-03-15" }
  ]}
/>
```

**Field Mapping Example:**
```json
{
  "field_mapping": {
    "tasks": "project-phases",
    "milestones": "key-dates",
    "start": "project-start-date",
    "end": "project-end-date"
  }
}
```

#### RadialProgressChart
Circular progress indicator.

```tsx
<RadialProgressChart
  value={75}
  max={100}
  label="Completion"
  color="primary"
/>
```

#### SmartChartWrapper
Automatically selects appropriate chart type based on data.

```tsx
<SmartChartWrapper
  data={[
    { name: "Jan", value: 100 },
    { name: "Feb", value: 150 },
    { name: "Mar", value: 200 }
  ]}
  chartType="auto"  // or 'bar', 'line', 'pie', 'area'
/>
```

#### AnalyticsSnapshot
Key metrics dashboard.

```tsx
<AnalyticsSnapshot
  metrics={[
    { label: "Total Users", value: "10,245", change: "+12%" },
    { label: "Active Projects", value: "87", change: "+5%" },
    { label: "Completion Rate", value: "94%", change: "+2%" }
  ]}
/>
```

### Layout Components

#### BentoWithImage
Grid layout with featured image.

```tsx
<BentoWithImage
  imageUrl="hero-image.jpg"
  imageAlt="Hero image"
  items={[
    { title: "Feature 1", description: "...", icon: <Icon /> },
    { title: "Feature 2", description: "...", icon: <Icon /> }
  ]}
/>
```

#### SmartGrid
Responsive grid that adapts to content.

```tsx
<SmartGrid
  items={reportSections}
  minColumnWidth="300px"
  gap="md"
/>
```

#### ComparisonGrid
Side-by-side comparison layout.

```tsx
<ComparisonGrid
  items={[
    { name: "Option A", features: [...], score: 85 },
    { name: "Option B", features: [...], score: 78 }
  ]}
  highlightBest
/>
```

### Content Components

#### AnalystOpinionBlock
Expert commentary and analysis.

```tsx
<AnalystOpinionBlock
  analyst={{
    name: "John Doe",
    title: "Senior Analyst",
    avatar: "avatar.jpg"
  }}
  opinion="Based on our analysis..."
  confidence="high"
/>
```

#### QuickStatsCard
Highlighted statistics.

```tsx
<QuickStatsCard
  stats={[
    { label: "ROI", value: "320%", trend: "up" },
    { label: "Time to Value", value: "6 months", trend: "neutral" }
  ]}
/>
```

#### SupportingEvidenceCard
Research sources and citations.

```tsx
<SupportingEvidenceCard
  sources={[
    { title: "Industry Report 2024", url: "...", type: "report" },
    { title: "Case Study: Company X", url: "...", type: "case-study" }
  ]}
/>
```

---

## Thesys Renderer Integration

The Thesys renderer connects wizard form data to AI-powered report generation.

### How It Works

1. **User submits wizard form** → Form data collected
2. **System constructs prompt** → Uses wizard's `system_prompt` + form data
3. **Calls Thesys API** → AI generates report content
4. **Component rendering** → Maps wizard components to report sections
5. **Theme application** → Applies report type theme

### Mapping Form Fields to Report Context

**Example wizard system prompt:**
```
Generate a technology evaluation report for {technology-name}.

Project Context:
- Organization: {organization-name}
- Team Size: {team-size}
- Budget: {budget-range}
- Timeline: {start-date} to {end-date}

Requirements:
{requirements-list}

Success Criteria:
{success-criteria}

Include:
1. Executive summary
2. Technology assessment
3. Implementation roadmap
4. Cost-benefit analysis
5. Risk assessment
```

**Placeholder Syntax:**
- `{field-id}`: Replaced with form field value
- `{field-id.label}`: Replaced with field's selected label (for selects)
- Conditional blocks supported

### Component Property Mapping

When adding components to a wizard, map form fields to component properties:

```json
{
  "component_id": "gantt-chart",
  "field_mapping": {
    "tasks": "implementation-phases",
    "startDate": "project-start",
    "endDate": "project-end",
    "milestones": "key-milestones"
  },
  "render_condition": "show-timeline === true"
}
```

**Render Conditions:**
- Simple: `field-id === 'value'`
- Multiple: `field-a === 'value' && field-b === 'value'`
- Negation: `field-id !== 'value'`

---

## Advanced Features

### Dynamic Field Visibility

Show/hide fields based on other field values:

```json
{
  "id": "cloud-provider",
  "label": "Cloud Provider",
  "type": "select",
  "options": [
    { "value": "aws", "label": "AWS" },
    { "value": "azure", "label": "Azure" }
  ]
},
{
  "id": "aws-region",
  "label": "AWS Region",
  "type": "select",
  "condition": "cloud-provider === 'aws'",
  "options": [...]
}
```

### Field Dependencies

Create cascading selections:

```json
{
  "id": "category",
  "label": "Category",
  "type": "select",
  "options": [
    { "value": "infrastructure", "label": "Infrastructure" },
    { "value": "security", "label": "Security" }
  ]
},
{
  "id": "subcategory",
  "label": "Subcategory",
  "type": "select",
  "dependsOn": "category",
  "options": {
    "infrastructure": [
      { "value": "compute", "label": "Compute" },
      { "value": "storage", "label": "Storage" }
    ],
    "security": [
      { "value": "iam", "label": "IAM" },
      { "value": "encryption", "label": "Encryption" }
    ]
  }
}
```

### Custom Validation

Add validation rules beyond `required`:

```json
{
  "id": "email",
  "label": "Email",
  "type": "text",
  "required": true,
  "validation": {
    "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$",
    "message": "Please enter a valid email address"
  }
},
{
  "id": "budget",
  "label": "Budget",
  "type": "number",
  "validation": {
    "min": 1000,
    "max": 10000000,
    "message": "Budget must be between $1,000 and $10,000,000"
  }
}
```

### Multi-Step Wizards

Break long forms into steps:

```json
{
  "steps": [
    {
      "id": "step-1",
      "title": "Project Details",
      "sections": [...]
    },
    {
      "id": "step-2",
      "title": "Technical Requirements",
      "sections": [...]
    },
    {
      "id": "step-3",
      "title": "Review",
      "sections": [...]
    }
  ]
}
```

---

## Examples & Templates

### Example 1: Practice Report Wizard

**Use Case:** Agile transformation assessment

```json
{
  "name": "Agile Transformation Wizard",
  "wizard_type": "practice",
  "practice_area": "Agile",
  "form_schema": {
    "sections": [
      {
        "id": "organization",
        "title": "Organization Details",
        "fields": [
          {
            "id": "org-size",
            "label": "Organization Size",
            "type": "select",
            "required": true,
            "options": [
              { "value": "small", "label": "1-50 employees" },
              { "value": "medium", "label": "51-500 employees" },
              { "value": "large", "label": "500+ employees" }
            ]
          },
          {
            "id": "current-methodology",
            "label": "Current Methodology",
            "type": "select",
            "required": true,
            "options": [
              { "value": "waterfall", "label": "Waterfall" },
              { "value": "hybrid", "label": "Hybrid" },
              { "value": "agile", "label": "Some Agile" },
              { "value": "none", "label": "No formal process" }
            ]
          }
        ]
      },
      {
        "id": "transformation",
        "title": "Transformation Goals",
        "fields": [
          {
            "id": "timeline",
            "label": "Transformation Timeline",
            "type": "select",
            "required": true,
            "options": [
              { "value": "3-months", "label": "3 months" },
              { "value": "6-months", "label": "6 months" },
              { "value": "12-months", "label": "12 months" },
              { "value": "ongoing", "label": "Ongoing initiative" }
            ]
          },
          {
            "id": "goals",
            "label": "Primary Goals",
            "type": "multiselect",
            "required": true,
            "options": [
              { "value": "faster-delivery", "label": "Faster delivery" },
              { "value": "quality", "label": "Improved quality" },
              { "value": "collaboration", "label": "Better collaboration" },
              { "value": "transparency", "label": "Increased transparency" }
            ]
          },
          {
            "id": "challenges",
            "label": "Current Challenges",
            "type": "textarea",
            "required": true,
            "rows": 4,
            "placeholder": "Describe the main challenges..."
          }
        ]
      }
    ]
  },
  "system_prompt": "Generate an Agile transformation report...\n\nOrganization: {org-size}\nCurrent State: {current-methodology}\nTimeline: {timeline}\nGoals: {goals}\nChallenges: {challenges}\n\n..."
}
```

### Example 2: Technology Evaluation with Gantt Chart

**Use Case:** Cloud migration planning

```json
{
  "name": "Cloud Migration Wizard",
  "wizard_type": "technology",
  "technology": "Cloud Infrastructure",
  "form_schema": {
    "sections": [
      {
        "id": "project",
        "title": "Migration Project",
        "fields": [
          {
            "id": "project-name",
            "label": "Project Name",
            "type": "text",
            "required": true
          },
          {
            "id": "start-date",
            "label": "Planned Start Date",
            "type": "date",
            "required": true
          },
          {
            "id": "target-date",
            "label": "Target Completion",
            "type": "date",
            "required": true
          },
          {
            "id": "phases",
            "label": "Migration Phases",
            "type": "textarea",
            "required": true,
            "rows": 6,
            "placeholder": "List each phase with duration...\nExample:\nAssessment: 2 weeks\nPlanning: 4 weeks\nPilot: 6 weeks\n...",
            "description": "One phase per line with duration"
          }
        ]
      }
    ]
  },
  "system_prompt": "...",
  "components": [
    {
      "component_id": "gantt-chart",
      "field_mapping": {
        "projectName": "project-name",
        "startDate": "start-date",
        "endDate": "target-date",
        "phases": "phases"
      },
      "display_order": 1
    }
  ]
}
```

### Example 3: Custom Component Integration

**Use Case:** Security assessment with radar chart

```json
{
  "components": [
    {
      "component_id": "skills-radar-card",
      "field_mapping": {
        "skills": [
          { "name": "Authentication", "fieldId": "auth-score" },
          { "name": "Authorization", "fieldId": "authz-score" },
          { "name": "Data Protection", "fieldId": "data-score" },
          { "name": "Network Security", "fieldId": "network-score" },
          { "name": "Monitoring", "fieldId": "monitoring-score" }
        ]
      },
      "render_condition": "include-assessment === true",
      "display_order": 2
    }
  ]
}
```

---

## Best Practices

### Schema Design

1. **Group related fields** into logical sections
2. **Use clear, descriptive labels** - avoid jargon
3. **Provide helpful descriptions** for complex fields
4. **Set sensible defaults** where applicable
5. **Make required fields obvious** - use `required: true`
6. **Limit choices** in dropdowns to prevent overwhelming users

### System Prompt Optimization

1. **Be specific** about desired output format
2. **Include clear instructions** for AI behavior
3. **Reference field values** using `{field-id}` syntax
4. **Provide context** about report purpose
5. **Specify desired sections** explicitly
6. **Include quality guidelines** (tone, depth, format)

**Good System Prompt Example:**
```
Generate a comprehensive technology evaluation report.

Context:
- Technology: {technology-name}
- Organization: {org-name}
- Use Case: {use-case}
- Budget: {budget-range}

Required Sections:
1. Executive Summary (2-3 paragraphs)
2. Technology Overview (detailed)
3. Evaluation Criteria (based on {evaluation-criteria})
4. Pros and Cons Analysis
5. Cost Analysis (reference {budget-range})
6. Implementation Timeline
7. Risk Assessment
8. Recommendation

Tone: Professional, data-driven
Depth: Detailed analysis with specific examples
Format: Markdown with clear headings
```

### Component Selection

1. **Match component to data type**
   - Timeline data → GanttChart
   - Capabilities/skills → SkillsRadarCard
   - Comparisons → ComparisonGrid
   
2. **Don't overuse components** - mix with text content
3. **Ensure data availability** - components need proper data
4. **Test rendering** before deploying
5. **Consider mobile responsiveness**

### Performance

1. **Minimize wizard components** - only add what's necessary
2. **Use conditional rendering** to hide unnecessary components
3. **Optimize images** in BentoWithImage components
4. **Limit multiselect options** to reasonable numbers
5. **Cache common wizard data**

### User Experience

1. **Progressive disclosure** - use multi-step wizards for long forms
2. **Provide inline help** - descriptions and tooltips
3. **Show validation immediately** - don't wait for submission
4. **Save progress** - auto-save for long forms
5. **Preview before generation** - let users review inputs
6. **Clear error messages** - explain what went wrong and how to fix

---

## Troubleshooting

### Wizard Not Appearing

**Problem:** Wizard doesn't show up when selecting a report type

**Solutions:**
1. Check `is_active = true` on `custom_wizards` table
2. Verify wizard is assigned to report type in `report_type_wizards`
3. Check priority values - higher priority wizards are selected first
4. Ensure technology/practice_area matches (if specified)
5. Confirm wizard_type matches report type

### Form Schema Validation Errors

**Problem:** Wizard won't save due to schema errors

**Solutions:**
1. Validate JSON syntax - use a JSON validator
2. Check required fields: `id`, `label`, `type` on all fields
3. Ensure `options` array present for select/multiselect fields
4. Verify section structure: `{ sections: [{ id, title, fields: [] }] }`
5. Check for duplicate field IDs

### Components Not Rendering

**Problem:** Wizard components don't appear in generated report

**Solutions:**
1. Verify `component_id` exists in `component_library` table
2. Check `field_mapping` - ensure referenced fields exist in form schema
3. Test `render_condition` - might be evaluating to false
4. Confirm `display_order` is set correctly
5. Check browser console for errors

### Field Mapping Not Working

**Problem:** Form data not populating component properties

**Solutions:**
1. Verify field IDs match exactly (case-sensitive)
2. Check data types - ensure compatibility
3. For nested properties, use dot notation: `config.setting`
4. Test with simple mapping first, then add complexity
5. Review component's expected prop structure

### AI Generation Issues

**Problem:** Generated reports don't match expectations

**Solutions:**
1. Improve system prompt clarity and specificity
2. Add more context from form fields
3. Include output format examples in prompt
4. Test prompt variations manually first
5. Review AI model selection (different models for different tasks)

### Assignment Priority Problems

**Problem:** Wrong wizard being selected

**Solutions:**
1. Review priority values - higher = higher priority
2. Check for technology/practice_area conflicts
3. Verify `is_default` flag - only one should be default per type
4. Test wizard selection logic:
   ```sql
   SELECT w.*, rtw.priority, rtw.technology, rtw.is_default
   FROM custom_wizards w
   JOIN report_type_wizards rtw ON w.id = rtw.wizard_id
   WHERE rtw.report_type_id = 'your-type-id'
   ORDER BY rtw.priority DESC;
   ```

---

## API Reference

### React Hooks

#### `useCustomWizards(filters?)`
Fetch active custom wizards with optional filtering.

```typescript
const { data: wizards, isLoading } = useCustomWizards({
  practiceArea: 'Agile',
  technology: 'JIRA'
});
```

**Returns:** `{ data: CustomWizard[], isLoading: boolean, error: Error | null }`

#### `useSaveCustomWizard()`
Create a new custom wizard.

```typescript
const { mutate: saveWizard } = useSaveCustomWizard();

saveWizard({
  name: "My Wizard",
  wizard_type: "technology",
  form_schema: {...},
  system_prompt: "..."
});
```

#### `useUpdateCustomWizard()`
Update an existing wizard.

```typescript
const { mutate: updateWizard } = useUpdateCustomWizard();

updateWizard({
  id: "wizard-id",
  name: "Updated Name",
  form_schema: {...}
});
```

#### `useDeleteCustomWizard()`
Delete a wizard.

```typescript
const { mutate: deleteWizard } = useDeleteCustomWizard();

deleteWizard("wizard-id");
```

### Edge Functions

#### `generate-wizard`
AI-powered wizard generation.

**Endpoint:** `POST /functions/v1/generate-wizard`

**Request:**
```json
{
  "name": "Cloud Migration Wizard",
  "description": "Plan cloud migration projects",
  "wizard_type": "technology",
  "requirements": "Collect infrastructure details, timeline, workloads, compliance..."
}
```

**Response:**
```json
{
  "form_schema": {...},
  "system_prompt": "...",
  "suggested_components": [
    { "component_id": "gantt-chart", "reason": "Timeline visualization" }
  ]
}
```

#### `c1` (Thesys Integration)
Generate reports from wizard data.

**Endpoint:** `POST /functions/v1/c1`

**Request:**
```json
{
  "wizard_id": "uuid",
  "form_data": {
    "field-id-1": "value",
    "field-id-2": "value"
  },
  "report_type": "technology"
}
```

**Response:**
```json
{
  "content": "Generated report markdown...",
  "components": [
    {
      "component_id": "gantt-chart",
      "props": {...}
    }
  ],
  "metadata": {
    "wizard_id": "uuid",
    "generated_at": "2024-01-01T00:00:00Z"
  }
}
```

### Database Tables Reference

#### `custom_wizards` Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Yes | Primary key |
| name | TEXT | Yes | Wizard name |
| description | TEXT | No | Wizard description |
| slug | TEXT | Yes | URL-friendly identifier |
| wizard_type | TEXT | Yes | Report type (technology, practice, etc.) |
| form_schema | JSONB | Yes | Form definition |
| system_prompt | TEXT | No | AI generation instructions |
| practice_area | TEXT | No | Practice area filter |
| technology | TEXT | No | Technology filter |
| is_active | BOOLEAN | No | Active status (default: true) |
| created_by | UUID | No | Creator user ID |

#### `wizard_components` Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Yes | Primary key |
| wizard_id | UUID | Yes | Foreign key to custom_wizards |
| component_id | TEXT | Yes | Component library reference |
| field_mapping | JSONB | No | Maps form fields to component props |
| render_condition | TEXT | No | When to display component |
| display_order | INTEGER | No | Order in report |

#### `report_type_wizards` Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | UUID | Yes | Primary key |
| report_type_id | UUID | Yes | Foreign key to report_types |
| wizard_id | UUID | Yes | Foreign key to custom_wizards |
| priority | INTEGER | No | Selection priority (default: 0) |
| technology | TEXT | No | Technology-specific assignment |
| practice_area | TEXT | No | Practice-specific assignment |
| is_default | BOOLEAN | No | Default wizard flag |

---

## Additional Resources

- **Built-in Wizard Examples**: See `src/features/custom-wizards/builtInWizards.ts`
- **Component Library**: Browse in Admin → Component Library
- **Report Types**: Configure in Admin → Report Types
- **Thesys Documentation**: See `docs/thesys-c1-*.md` files
- **Form Customization**: See `docs/report-form-customization-guide.md`

---

## Support

For additional help:
1. Check the Admin dashboard tooltips
2. Review existing wizard examples
3. Test in a non-production environment first
4. Check browser console for detailed errors
5. Review database logs for backend issues

---

*Last Updated: 2024*
*Version: 1.0*
