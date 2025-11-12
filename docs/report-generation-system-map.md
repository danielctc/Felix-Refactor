# Report Generation System - Visual Map & Architecture

## System Overview

This document provides a visual map of all components, flows, and relationships involved in report generation, followed by recommendations for simplification.

---

## 1. User Entry Points & Template Selection

```mermaid
graph TD
    A[User Lands on Dashboard] --> B{Where do they start?}
    B --> C[Quick Start Templates<br/>ReportTypeSelector.tsx]
    B --> D[Report Wizard Page<br/>/reports/new]
    B --> E[Admin Template Management<br/>Multiple Admin Pages]
    
    C --> F[Template Card Click]
    D --> F
    E --> G[Admin Creates/Edits Templates]
    
    F --> H{Template Type?}
    H --> I[quick-start → Navigate to Wizard]
    H --> J[custom-wizard → Navigate to Wizard]
    H --> K[report-type → Direct Form]
    
    style C fill:#e1f5ff
    style D fill:#e1f5ff
    style E fill:#ffe1e1
```

---

## 2. Template & Wizard Data Sources

```mermaid
graph LR
    subgraph Database_Tables
        QST[(quick_start_templates)]
        CW[(custom_wizards)]
        RT[(report_template)]
        RTypes[(report_types)]
    end
    
    subgraph Code_Sources
        BIW[Built-in Wizards<br/>builtInWizards.ts]
        CT[Control Frame Templates<br/>control-frame-templates.ts]
        SPF[Specific Form Types<br/>TechnologyReportForm<br/>VendorReportForm<br/>PracticeReportForm<br/>AgileWizardForm<br/>ComparisonReportForm]
    end
    
    subgraph Hooks_Loading
        UTG[useTemplateGallery]
        URT[useReportTemplates]
        UCW[useCustomWizards]
    end
    
    QST --> UTG
    CW --> UTG
    CW --> UCW
    RT --> URT
    BIW --> UCW
    
    UTG --> RTS[ReportTypeSelector]
    URT --> ART[AdminReportTemplates]
    UCW --> ACW[AdminCustomWizards]
    
    style Database_Tables fill:#fff4e1
    style Code_Sources fill:#e1ffe1
    style Hooks_Loading fill:#f4e1ff
```

---

## 3. Form Rendering System (Multiple Paths)

```mermaid
graph TD
    A[User Selects Template] --> B{Which Form System?}
    
    B --> C[Dynamic Wizard Form<br/>DynamicWizardForm.tsx]
    B --> D[Multi-Step Wizard Form<br/>MultiStepWizardForm.tsx]
    B --> E[Specific Report Forms<br/>5 different form components]
    
    C --> C1[Renders from form_schema JSON]
    D --> D1[Renders from form_schema JSON<br/>with step navigation]
    E --> E1[Hard-coded form fields<br/>per report type]
    
    C1 --> F[Form Submission]
    D1 --> F
    E1 --> F
    
    F --> G[useReportBuilder hook]
    
    style C fill:#ffe1e1
    style D fill:#ffe1e1
    style E fill:#ffe1e1
```

---

## 4. Report Building Pipeline

```mermaid
sequenceDiagram
    participant User
    participant Form
    participant useReportBuilder
    participant PromptEnhancer
    participant ThesysAPI
    participant BuildEdgeFunction
    participant Database
    
    User->>Form: Submit form data
    Form->>useReportBuilder: buildReport(options)
    useReportBuilder->>PromptEnhancer: Enhance prompt for report type
    Note over PromptEnhancer: practicePromptEnhancer<br/>agileRolloutPromptEnhancer
    useReportBuilder->>ThesysAPI: publishDesign()
    ThesysAPI->>BuildEdgeFunction: POST /build
    BuildEdgeFunction->>BuildEdgeFunction: Process with AI
    BuildEdgeFunction->>Database: Insert report progress
    BuildEdgeFunction->>Database: Insert final report
    useReportBuilder->>Database: Poll for completion
    Database-->>useReportBuilder: Report status updates
    useReportBuilder-->>User: Show progress modal
    User->>User: View completed report
```

---

## 5. Component Registry & Rendering

```mermaid
graph TD
    A[Generated Report Data] --> B[Display Components]
    
    B --> C[Standard Components<br/>from componentRegistry.ts]
    B --> D[Report Studio Components<br/>from report-studio/]
    B --> E[Dashboard Components<br/>from dashboards/c1/]
    
    C --> C1[gantt-chart]
    C --> C2[cost-breakdown-card]
    C --> C3[skills-radar-card]
    C --> C4[supporting-evidence-card]
    C --> C5[analytics-snapshot]
    
    D --> D1[SmartGrid]
    D --> D2[ComparisonGrid]
    D --> D3[GanttChart]
    D --> D4[AdoptionCurves]
    D --> D5[+ 15 more components]
    
    E --> E1[C1 Themed Components]
    
    style C fill:#e1f5ff
    style D fill:#ffe1e1
    style E fill:#fff4e1
```

---

## 6. Admin Management Surfaces (17 Pages!)

```mermaid
graph TD
    Admin[Admin User] --> Pages{Admin Pages}
    
    Pages --> P1[AdminReportTypes]
    Pages --> P2[AdminReportTemplates]
    Pages --> P3[AdminCustomWizards]
    Pages --> P4[AdminQuickStartTemplates]
    Pages --> P5[AdminControlFrames]
    Pages --> P6[AdminPrompts]
    Pages --> P7[AdminReportTypeWizards]
    Pages --> P8[AdminReportTypeAssets]
    Pages --> P9[AdminBentoManagement]
    Pages --> P10[AdminComponentLibrary]
    Pages --> P11[AdminDesignSystem]
    Pages --> P12[AdminWizardMarketplace]
    Pages --> P13[AdminPartners]
    Pages --> P14[AdminUsers]
    Pages --> P15[AdminAdvertisements]
    Pages --> P16[AdminAnalytics]
    Pages --> P17[AdminSettings + more...]
    
    style Pages fill:#ff6b6b
    style P1 fill:#ffe1e1
    style P2 fill:#ffe1e1
    style P3 fill:#ffe1e1
    style P4 fill:#ffe1e1
```

---

## 7. File Location Map

### Core Report Generation
```
src/features/
├── report-wizard/
│   ├── ReportTypeSelector.tsx          [Entry: Template selection]
│   ├── forms/
│   │   ├── TechnologyReportForm.tsx    [Specific form type]
│   │   ├── VendorReportForm.tsx        [Specific form type]
│   │   ├── PracticeReportForm.tsx      [Specific form type]
│   │   ├── AgileWizardForm.tsx         [Specific form type]
│   │   └── ComparisonReportForm.tsx    [Specific form type]
│   ├── hooks/
│   │   ├── useReportTemplates.ts       [Loads report_template table]
│   │   └── useTemplateGallery.ts       [Loads quick_start_templates]
│   ├── practicePromptEnhancer.ts       [Prompt enhancement]
│   └── agileRolloutPromptEnhancer.ts   [Prompt enhancement]
│
├── custom-wizards/
│   ├── DynamicWizardForm.tsx           [Dynamic form renderer]
│   ├── MultiStepWizardForm.tsx         [Multi-step form renderer]
│   ├── WizardComponentRenderer.tsx     [Component display]
│   ├── componentRegistry.ts            [Component mapping]
│   ├── builtInWizards.ts              [Hard-coded wizard definitions]
│   └── hooks.ts                        [useCustomWizards]
│
└── reports/
    └── useReportBuilder.ts             [Main build orchestrator]
```

### Admin Management
```
src/pages/
├── AdminReportTypes.tsx               [Manage report_types table]
├── AdminReportTemplates.tsx           [Manage report_template table]
├── AdminCustomWizards.tsx             [Manage custom_wizards table]
├── AdminQuickStartTemplates.tsx       [Manage quick_start_templates]
├── AdminControlFrames.tsx             [Manage control_frames table]
├── AdminPrompts.tsx                   [Manage prompts table]
├── AdminReportTypeWizards.tsx         [Link wizards to types]
├── AdminReportTypeAssets.tsx          [Manage visual assets]
└── [10+ more admin pages...]
```

### Backend
```
supabase/functions/
├── build/
│   ├── index.ts                       [Main report generation]
│   ├── control-frame.ts               [Template loading]
│   └── tool-integration.ts            [AI tool calling]
└── generate-wizard/                   [AI wizard generation]
```

---

## 8. Database Schema Relationships

```mermaid
erDiagram
    quick_start_templates ||--o| custom_wizards : "wizard_id"
    custom_wizards ||--o{ wizard_components : "wizard_id"
    wizard_components }o--|| component_library : "component_id"
    
    report_types ||--o{ report : "report_type"
    report_types ||--o{ report_type_assets : "report_type_id"
    report_types ||--o{ report_type_wizards : "report_type_id"
    
    report_template }o--|| report_types : "report_type"
    
    control_frames ||--o{ report : "used in build"
    prompts ||--o{ report : "used in build"
    
    report }o--|| profiles : "created_by"
    
    quick_start_templates {
        uuid id PK
        uuid wizard_id FK
        string title
        string description
        boolean is_featured
        int display_order
    }
    
    custom_wizards {
        uuid id PK
        string name
        string slug
        jsonb form_schema
        text system_prompt
    }
    
    report_template {
        uuid id PK
        string name
        string report_type FK
        jsonb template_data
        boolean is_public
    }
    
    report_types {
        string id PK
        string name
        jsonb visual_config
    }
```

---

## User Journey Analysis & Simplification Plan

### Current Problems Identified

#### 🔴 **Problem 1: Template Confusion (4 Systems)**
**Location:** Multiple overlapping systems
- `quick_start_templates` (database)
- `custom_wizards` (database)
- `report_template` (database)
- Built-in wizards (code)

**Impact:** Users don't know which template system to use, admins maintain 4 parallel systems.

---

#### 🔴 **Problem 2: Duplicate Form Systems (3 Implementations)**
**Location:** `src/features/custom-wizards/` and `src/features/report-wizard/forms/`
- `DynamicWizardForm.tsx` - generic JSON-based
- `MultiStepWizardForm.tsx` - multi-step JSON-based  
- 5x specific form files (Technology, Vendor, Practice, Agile, Comparison)

**Impact:** Code duplication, inconsistent UX, hard to maintain.

---

#### 🔴 **Problem 3: Admin Overload (17+ Pages)**
**Location:** `src/pages/Admin*.tsx`
- Too many admin surfaces for overlapping concerns
- No clear hierarchy or workflow
- AdminReportTypes vs AdminReportTemplates vs AdminCustomWizards vs AdminQuickStartTemplates

**Impact:** Admins get lost, duplicate work across pages.

---

#### 🔴 **Problem 4: Component Rendering Split**
**Location:** Multiple component directories
- `componentRegistry.ts` (6 components)
- `report-studio/` (20+ components)
- `dashboards/c1/components/` (7+ components)

**Impact:** Hard to find components, unclear which to use when.

---

#### 🔴 **Problem 5: Unclear Entry Points**
**Location:** Multiple starting points
- Dashboard → ReportTypeSelector
- Direct to /reports/new
- Admin pages
- Legacy routes

**Impact:** Users get confused about where to start.

---

### 🎯 Simplification Plan (Do Not Execute)

#### **Phase 1: Consolidate Template System**
**Goal:** One unified template system

**Actions:**
1. **Merge into single `report_templates` table** with type field:
   - type: 'quick-start' | 'custom-wizard' | 'predefined'
   - Migrate data from `quick_start_templates` and `custom_wizards`
   - Keep `report_template` as the source of truth

2. **Remove `builtInWizards.ts`** - move to database

3. **Update hooks:**
   - Consolidate `useTemplateGallery`, `useReportTemplates`, `useCustomWizards` into single `useReportTemplates` hook

4. **Simplify admin:**
   - Merge AdminReportTemplates, AdminCustomWizards, AdminQuickStartTemplates → single `AdminTemplates` page

**Files to modify:**
- Create migration to merge tables
- Refactor `src/features/report-wizard/hooks/useTemplateGallery.ts`
- Delete `src/features/custom-wizards/builtInWizards.ts`
- Merge 3 admin pages into one

---

#### **Phase 2: Unify Form System**
**Goal:** Single dynamic form renderer

**Actions:**
1. **Keep only `MultiStepWizardForm.tsx`** as the universal form renderer

2. **Convert specific forms to JSON schemas:**
   - TechnologyReportForm → technology-form-schema.json
   - VendorReportForm → vendor-form-schema.json
   - etc.
   - Store these in `report_templates.form_schema`

3. **Delete:**
   - `DynamicWizardForm.tsx` (less featured than MultiStepWizardForm)
   - All 5 specific form components
   - `src/features/report-wizard/forms/` entire directory

4. **Update routing:**
   - All template clicks → navigate to `/reports/new?templateId={id}`
   - Single form component loads schema from template

**Files to delete:**
- `src/features/custom-wizards/DynamicWizardForm.tsx`
- `src/features/report-wizard/forms/*.tsx` (5 files)

**Files to enhance:**
- `src/features/custom-wizards/MultiStepWizardForm.tsx` (add all field types)

---

#### **Phase 3: Consolidate Admin Pages**
**Goal:** Reduce 17 admin pages to 5-7 logical sections

**New Structure:**
```
/admin/templates          [Merge: ReportTemplates, QuickStart, CustomWizards]
/admin/content            [Merge: Prompts, ControlFrames, Partners, ReferenceSources]
/admin/design             [Merge: DesignSystem, ComponentLibrary, ReportTypeAssets]
/admin/configuration      [Merge: ReportTypes, BentoManagement, Settings]
/admin/users              [Keep as-is]
/admin/analytics          [Merge: Analytics, ReportCosts, EdgeFunctionErrors]
/admin/marketplace        [Keep: WizardMarketplace, Advertisements, FeaturedContent]
```

**Files to consolidate:**
- Create 5-7 new admin pages with tabbed interfaces
- Delete 10+ individual admin pages

---

#### **Phase 4: Unify Component System**
**Goal:** Single component library with clear usage

**Actions:**
1. **Move all report components to `src/components/report-studio/`**
   - Migrate from `dashboards/c1/components/`
   - Update imports across codebase

2. **Expand `componentRegistry.ts`** to include ALL report components (not just 6)

3. **Create component categories:**
   - Charts (Gantt, AdoptionCurves, RadialProgress)
   - Cards (Cost, Skills, Evidence, Summary)
   - Layouts (SmartGrid, BentoWithImage, ComparisonGrid)
   - Display (EmptyState, QuickStats, Skeleton)

4. **Update exports in `src/components/report-studio/index.ts`**

**Files to modify:**
- `src/features/custom-wizards/componentRegistry.ts` (expand to 25+ components)
- Move 7 files from `dashboards/c1/components/` to `report-studio/`

---

#### **Phase 5: Simplify Entry Points**
**Goal:** One clear path to create reports

**Actions:**
1. **Make Dashboard the ONLY entry point** for users:
   - Remove direct navigation to `/reports/new` from main nav
   - Dashboard → Browse Templates → Select → Generate

2. **Single user flow:**
   ```
   Dashboard → ReportTypeSelector (All Templates) → 
   Click Template → /reports/new?templateId=X → 
   MultiStepWizardForm → Generate → View Report
   ```

3. **Remove legacy routes and redirects**

**Files to modify:**
- Update navigation in `AppSidebar.tsx`
- Simplify routing in `App.tsx`
- Update `ReportTypeSelector.tsx` to be the single source

---

### Summary of Deletions

**Code to Delete (~2,500 lines):**
- ✅ 5 specific form components (TechnologyReportForm, VendorReportForm, etc.)
- ✅ DynamicWizardForm.tsx
- ✅ builtInWizards.ts
- ✅ 10+ admin pages (merge into 5-7)
- ✅ 3 template hooks (merge into 1)

**Database Tables to Merge:**
- ✅ quick_start_templates → report_templates
- ✅ custom_wizards → report_templates

**Admin Pages to Consolidate:**
- ✅ 17 pages → 7 pages (60% reduction)

---

### Expected Benefits

1. **For Users:**
   - Clear, single path to create reports
   - No confusion about template types
   - Consistent form experience

2. **For Admins:**
   - 60% fewer admin pages to navigate
   - Single template management interface
   - Easier to understand system

3. **For Developers:**
   - 2,500+ fewer lines of code to maintain
   - Single form system to enhance
   - Clearer component organization

4. **For Performance:**
   - Fewer database queries (consolidated tables)
   - Smaller bundle size (deleted components)
   - Faster page loads

---

### Risk Assessment

**Low Risk:**
- ✅ Consolidating admin pages (admin-only impact)
- ✅ Moving components (pure refactor)

**Medium Risk:**
- ⚠️ Merging form systems (need thorough testing)
- ⚠️ Database migrations (need backup strategy)

**High Risk:**
- 🔴 Changing template system (impacts existing templates)
- 🔴 Removing entry points (changes user behavior)

**Recommendation:** Execute in phases, with full testing between each phase.
