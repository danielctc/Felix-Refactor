# Canvas Lens (Felix) - Comprehensive System Guide

**Version:** 2.0  
**Last Updated:** 2025-11-13  
**Status:** Production Ready

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Database Schema](#database-schema)
4. [User Journeys](#user-journeys)
5. [Admin Guide](#admin-guide)
6. [Security & Authentication](#security--authentication)
7. [Performance Optimizations](#performance-optimizations)
8. [Recent Improvements](#recent-improvements)
9. [Troubleshooting](#troubleshooting)

---

## System Overview

Canvas Lens (Felix) is a comprehensive AI-powered report generation and management platform built on React, TypeScript, Tailwind CSS, and Lovable Cloud (Supabase backend).

### Core Features

- **AI-Powered Report Generation**: Multiple report types (Technology, Vendor, Practice, Comparison)
- **Custom Wizard Builder**: Create and share custom form wizards for report generation
- **Partner Management**: Directory of technology partners with tagging and categorization
- **Bento Dashboard Layout**: Customizable grid-based dashboard components
- **Design System**: Centralized theme management with HSL color tokens
- **Role-Based Access Control**: Admin, Superadmin, and User roles with granular permissions
- **Advertisement System**: Managed ad placements within reports
- **Analytics & Tracking**: Comprehensive event tracking and quality scoring

### Technology Stack

**Frontend:**
- React 18.3.1 with TypeScript
- Vite for build tooling
- Tailwind CSS with custom design tokens
- React Query for data fetching and caching
- React Router for navigation
- Shadcn UI components

**Backend (Lovable Cloud):**
- Supabase PostgreSQL database
- Row-Level Security (RLS) policies
- Edge Functions for serverless logic
- Storage buckets for media assets
- Real-time subscriptions

**AI Integration:**
- Multiple AI providers (OpenAI, Anthropic, Google)
- Thesys API for report generation
- Tool calling and context enrichment

---

## Architecture

### Component Hierarchy

```
main.tsx
└── App.tsx (Routes & Auth)
    ├── DashboardLayout.tsx (Sidebar + Navigation)
    │   ├── AppSidebar.tsx
    │   ├── ThemeToggle.tsx
    │   └── BurgerMenu.tsx
    │
    ├── Public Routes
    │   ├── Landing.tsx (/)
    │   └── Auth.tsx (/auth)
    │
    ├── Authenticated Routes
    │   ├── Dashboard.tsx (/home)
    │   ├── Reports.tsx (/reports)
    │   ├── Partners.tsx (/partners)
    │   ├── ReportWizard.tsx (/reports/new)
    │   └── Settings.tsx (/settings)
    │
    └── Admin Routes (Protected by useRequireAdmin)
        ├── AdminSettings.tsx
        ├── AdminUsers.tsx
        ├── AdminPartners.tsx
        ├── AdminReportTypes.tsx
        ├── AdminCustomWizards.tsx
        ├── AdminDesignSystem.tsx
        ├── AdminBentoManagement.tsx
        ├── AdminPrompts.tsx
        ├── AdminReferenceSources.tsx
        ├── AdminAdvertisements.tsx
        ├── AdminFeaturedContent.tsx
        ├── AdminAnalytics.tsx
        └── AdminReportCosts.tsx
```

### Data Flow

```mermaid
graph TB
    A[User Interface] -->|User Actions| B[React Components]
    B -->|API Calls| C[React Query Hooks]
    C -->|Database Operations| D[Supabase Client]
    D -->|RLS Validation| E[PostgreSQL Database]
    D -->|Serverless Logic| F[Edge Functions]
    F -->|External APIs| G[AI Providers]
    F -->|Data Enrichment| E
    E -->|Real-time Updates| D
    D -->|Cached Data| C
    C -->|UI Updates| B
```

### Feature Modules

**Reports Module** (`src/features/reports/`)
- Report listing and management
- Content editing and preview
- Featured reports
- Social intelligence integration
- Type-specific theming

**Custom Wizards** (`src/features/custom-wizards/`)
- Dynamic form generation
- Multi-step wizard flows
- Component registry
- Import/export functionality
- Usage tracking

**Bento Layout** (`src/features/bento-layout/`)
- Grid-based dashboard
- Drag-and-drop ordering
- Component library
- Template saving/loading
- Image management

**Design System** (`src/features/design-system/`)
- Token management (colors, typography, spacing)
- Theme provider
- CSS variable generation
- Real-time preview

**Admin Features** (`src/features/admin/`)
- User management with role assignment
- Partner directory administration
- Advertisement campaign management
- Analytics dashboard
- Prompt experimentation
- Reference source curation

---

## Database Schema

### Core Tables

#### `user_profiles`
User account information and status.

| Column | Type | Description |
|--------|------|-------------|
| user_id | uuid | FK to auth.users (PK) |
| email | text | User email |
| company_name | text | Organization name |
| job_title | text | Job title |
| status | profile_status | `pending`, `active`, `suspended` |
| created_at | timestamp | Account creation |
| updated_at | timestamp | Last profile update |

**RLS Policies:**
- Users can view their own profile
- Admins can view all profiles
- Users can update their own profile

---

#### `user_roles`
Role-based access control (RBAC) system.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | FK to auth.users |
| role | app_role | `admin`, `superadmin`, `user` |

**RLS Policies:**
- Only admins can view/manage roles
- Uses `has_role()` security definer function to prevent recursive RLS issues

**Security Function:**
```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;
```

---

#### `user_tokens`
Credit system for report generation.

| Column | Type | Description |
|--------|------|-------------|
| user_id | uuid | FK to auth.users (PK) |
| tokens_remaining | integer | Available credits |
| tokens_total | integer | Total credits issued |
| updated_at | timestamp | Last token update |

**Functions:**
- `deduct_user_token(user_id)`: Decrements token count if > 0
- Auto-initialized with 10 tokens on signup

---

#### `report`
Generated reports and their metadata.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| slug | text | URL-safe identifier (unique) |
| title | text | Report title |
| content | jsonb | AI-generated content |
| report_type | text | Technology, Vendor, Practice, etc. |
| display_type | text | Rendering template |
| status | report_status | `draft`, `published`, `archived` |
| user_id | uuid | Report owner |
| tenant_id | uuid | Multi-tenancy support (NULL = global) |
| is_confidential | boolean | Private report flag |
| is_sticky | boolean | Pin to top of list |
| sticky_order | integer | Sort order for pinned reports |
| featured_type | text | Featured category |
| control_frame_version | text | Prompt version used |
| detail_level | text | `minimal`, `standard`, `comprehensive` |
| credits_used | integer | Cost in credits |
| tool_execution_count | integer | Number of tools called |
| rube_insights_count | integer | External research insights |
| tool_results_summary | jsonb | Tool call results |
| created_at | timestamp | Generation time |
| updated_at | timestamp | Last modification |

**RLS Policies:**
- Users can view their own reports
- Users can view non-confidential published reports in their tenant
- Admins can view all reports
- Superadmins can manage all reports
- Authenticated users can create reports
- Pending users blocked from creating reports

---

#### `report_types`
Configurable report type definitions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Report type name |
| description | text | Type description |
| chart_config | jsonb | Color schemes and gradients |
| is_active | boolean | Visibility flag |

**Chart Config Structure:**
```json
{
  "colors": ["hsl(var(--chart-1))", "hsl(var(--chart-2))", ...],
  "gradients": ["linear-gradient(...)"],
  "useGradients": false
}
```

---

#### `report_costs`
Credit pricing per report type and detail level.

| Column | Type | Description |
|--------|------|-------------|
| report_type | text | Type identifier |
| detail_level | text | `minimal`, `standard`, `comprehensive` |
| base_credits | integer | Base cost |
| rube_per_insight_credits | numeric | Cost per external insight |
| enabled | boolean | Pricing active |

---

#### `report_quality_scores`
Automated quality metrics for generated reports.

| Column | Type | Description |
|--------|------|-------------|
| report_slug | text | FK to report |
| overall_score | numeric | Aggregate quality (0-100) |
| completeness_score | numeric | Content coverage |
| depth_score | numeric | Analysis depth |
| visualization_score | numeric | Chart quality |
| freshness_score | numeric | Data recency |
| word_count | integer | Total words |
| chart_count | integer | Number of charts |
| section_count | integer | Number of sections |
| tool_calls_count | integer | AI tool invocations |
| context_bundle_count | integer | Research sources |
| external_sources_count | integer | External references |
| generation_time_seconds | integer | Processing time |
| model_used | text | AI model name |
| prompt_version | text | Control frame version |
| experiment_id | uuid | A/B test reference |
| experiment_variant | text | Control or variant |

---

#### `custom_wizards`
User-created report generation wizards.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| slug | text | URL identifier |
| name | text | Wizard title |
| description | text | Purpose description |
| wizard_type | text | Category |
| practice_area | text | Domain filter |
| technology | text | Tech stack filter |
| icon_name | text | Lucide icon name |
| tags | text[] | Search keywords |
| form_schema | jsonb | Dynamic form definition |
| system_prompt | text | AI instructions |
| is_active | boolean | Visibility |
| is_published | boolean | Public availability |
| is_featured | boolean | Highlight on dashboard |
| featured_order | integer | Sort priority |
| usage_count | integer | Number of uses |
| last_used_at | timestamp | Last execution |
| created_by | uuid | Creator user_id |

**Form Schema Structure:**
```json
{
  "sections": [
    {
      "title": "Section Name",
      "fields": [
        {
          "id": "field_id",
          "type": "text|textarea|select|checkbox",
          "label": "Field Label",
          "required": true,
          "options": ["Option 1", "Option 2"],
          "condition": {
            "field": "other_field_id",
            "operator": "equals|contains",
            "value": "expected_value"
          }
        }
      ]
    }
  ]
}
```

---

#### `partners`
Technology partner directory.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Partner name |
| category | text | Business category |
| description | text | Company description |
| website_url | text | Homepage URL |
| logo_url | text | Logo image path |
| tags | text[] | Technology keywords |
| sponsored | boolean | Paid promotion |
| engagement_score | integer | Activity metric |
| manual_veto_required | boolean | Requires admin approval |
| hidden | boolean | Visibility flag |
| hidden_reason | text | Admin notes for hiding |
| is_active | boolean | Searchable status |
| last_active_at | timestamp | Last activity |

**RLS Policies:**
- Anyone can view active partners
- Admins can manage partners
- Pending users blocked from viewing

---

#### `control_frame_templates`
System prompts for AI report generation.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Template name |
| version | text | Version identifier |
| description | text | Purpose description |
| content | text | Full system prompt |
| detail_level | text | Target detail level |
| rube_required | boolean | Force external research |
| enable_rube_fallback | boolean | Allow research on demand |
| max_rube_insights | integer | Research result limit |
| is_active | boolean | Usable in production |

---

#### `design_tokens`
Theme configuration for the application.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Token set name |
| tokens | jsonb | All design tokens |

**Token Structure:**
```json
{
  "colors": {
    "primary": { "h": 221, "s": 83, "l": 53 },
    "secondary": { "h": 210, "s": 40, "l": 96.1 },
    "accent": { "h": 210, "s": 40, "l": 96.1 },
    "background": { "h": 0, "s": 0, "l": 100 },
    "foreground": { "h": 222.2, "s": 84, "l": 4.9 }
  },
  "typography": {
    "fontFamily": {
      "sans": "Inter, sans-serif",
      "mono": "JetBrains Mono, monospace"
    },
    "fontSize": {
      "xs": "0.75rem",
      "sm": "0.875rem",
      "base": "1rem",
      "lg": "1.125rem",
      "xl": "1.25rem"
    }
  },
  "spacing": { ... },
  "borderRadius": { ... },
  "shadows": { ... }
}
```

---

#### `bento_layout`
Dashboard component configuration.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| page_route | text | Dashboard page path |
| component_id | text | Unique component identifier |
| content_type | text | Component category |
| label | text | Display name |
| description | text | Purpose description |
| route | text | Link destination |
| edit_route | text | Admin edit page |
| grid_span | text | Tailwind grid classes |
| display_order | integer | Sort position |
| has_content | boolean | Data populated |
| is_active | boolean | Visible on dashboard |
| image_url | text | Background image |
| image_alt | text | Image description |
| video_url | text | Background video |

**Grid Span Examples:**
- `col-span-1 row-span-1` - Small tile
- `col-span-2 row-span-1` - Wide tile
- `col-span-1 row-span-2` - Tall tile

---

#### `advertisements`
Managed ad placements.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| name | text | Campaign name |
| title | text | Ad headline |
| description | text | Ad copy |
| image_url | text | Creative asset |
| link_url | text | Click destination |
| placement | text | Location in UI |
| status | advertisement_status | `draft`, `active`, `paused`, `completed` |
| starts_at | timestamp | Campaign start |
| ends_at | timestamp | Campaign end |
| impressions | integer | View count |
| clicks | integer | Click count |
| spend | numeric | Budget allocation |
| is_active | boolean | Serving status |

---

#### `featured_content`
Highlighted content on dashboard.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| title | text | Content title |
| description | text | Content description |
| media_type | text | `image` or `video` |
| image_url | text | Image path |
| video_url | text | Video path |
| link_url | text | Click destination |
| views | integer | View count |
| clicks | integer | Click count |
| last_viewed_at | timestamp | Last view time |
| last_clicked_at | timestamp | Last click time |
| is_active | boolean | Visibility |

---

#### `analytics_event`
User activity tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | FK to auth.users |
| session_id | uuid | Browser session |
| event | text | Event name |
| route | text | Page path |
| report_slug | text | Related report |
| partner_id | uuid | Related partner |
| vendor | text | Technology vendor |
| tech_tags | text[] | Related technologies |
| tenant_id | uuid | Multi-tenancy |
| meta | jsonb | Additional data |
| created_at | timestamp | Event time |

**Common Events:**
- `page_view`
- `report_created`
- `report_viewed`
- `wizard_started`
- `wizard_completed`
- `partner_viewed`
- `ad_impression`
- `ad_click`

---

### Relationship Diagram

```mermaid
erDiagram
    user_profiles ||--o{ user_roles : has
    user_profiles ||--|| user_tokens : has
    user_profiles ||--o{ report : creates
    user_profiles ||--o{ custom_wizards : creates
    user_profiles ||--o{ analytics_event : generates
    
    report }o--|| report_types : belongs_to
    report ||--o| report_quality_scores : has
    report }o--|| control_frame_templates : uses
    
    custom_wizards ||--o{ report_type_wizards : mapped_to
    report_types ||--o{ report_type_wizards : uses
    report_types ||--o| report_type_assets : has
    report_types ||--o{ report_costs : priced_by
    
    bento_layout }o--|| design_tokens : themed_by
    
    partners ||--o{ analytics_event : tracked_in
    
    advertisements ||--o{ analytics_event : tracked_in
    featured_content ||--o{ analytics_event : tracked_in
```

---

## User Journeys

### Journey 1: New User Onboarding

```mermaid
sequenceDiagram
    actor User
    participant Landing
    participant Auth
    participant DB
    participant Dashboard
    
    User->>Landing: Visit site
    Landing->>User: Show hero + features
    User->>Auth: Click "Sign Up"
    Auth->>User: Show signup form
    User->>Auth: Submit email/password/details
    Auth->>DB: Create auth.users entry
    DB->>DB: Trigger handle_new_user_profile()
    DB->>DB: Create user_profiles (status=pending)
    DB->>DB: Create user_tokens (10 credits)
    Auth->>User: Show "Pending Approval" page
    
    Note over User,Dashboard: Admin approves user
    
    Dashboard->>DB: Update user_profiles.status=active
    User->>Dashboard: Refresh page
    Dashboard->>User: Show full dashboard
```

**Steps:**
1. User lands on `/` (Landing page)
2. Clicks "Get Started" → redirected to `/auth`
3. Fills signup form (email, password, company name, job title)
4. Submits form → triggers `handle_new_user_profile()` function
5. User profile created with `status = 'pending'`
6. User redirected to `/pending-approval` page
7. Admin approves user via `/admin/users` (sets `status = 'active'`)
8. User can now access full application

---

### Journey 2: Creating a Report

```mermaid
sequenceDiagram
    actor User
    participant Dashboard
    participant Wizard
    participant Builder
    participant EdgeFunc
    participant AI
    participant DB
    
    User->>Dashboard: Click "New Report"
    Dashboard->>Wizard: Show /reports/new
    Wizard->>User: Select report type
    User->>Wizard: Choose "Technology Report"
    Wizard->>User: Show custom wizard form
    User->>Wizard: Fill form fields
    Wizard->>Builder: Submit form data
    Builder->>DB: Check user_tokens
    DB->>Builder: tokens_remaining > 0
    Builder->>EdgeFunc: POST /build (form data)
    EdgeFunc->>DB: Fetch control_frame_template
    EdgeFunc->>DB: Fetch report_costs
    EdgeFunc->>AI: Generate report (streaming)
    AI-->>EdgeFunc: Stream chunks
    EdgeFunc-->>Builder: Stream progress updates
    Builder->>User: Show progress modal
    AI->>EdgeFunc: Complete generation
    EdgeFunc->>DB: Insert report record
    EdgeFunc->>DB: Call deduct_user_token()
    EdgeFunc->>Builder: Return report slug
    Builder->>User: Redirect to /reports/[slug]
```

**Steps:**
1. User clicks "Create New Report" on dashboard
2. Navigates to `/reports/new`
3. Selects report type (Technology, Vendor, Practice, Comparison)
4. Fills out dynamic wizard form
5. Clicks "Generate Report"
6. `useReportBuilder` hook validates form data
7. Checks user has available credits
8. Calls `/build` edge function with:
   - Report type
   - Form field values
   - User preferences (detail level, customization)
9. Edge function:
   - Fetches appropriate control frame template
   - Enriches context with external research (if enabled)
   - Calls AI provider (Thesys API) for generation
   - Streams progress updates back to client
   - Deducts credits from user account
   - Saves report to database
10. User redirected to report view page
11. Report appears in user's `/reports` list

---

### Journey 3: Admin Managing Partners

```mermaid
sequenceDiagram
    actor Admin
    participant Sidebar
    participant AdminPage
    participant DB
    participant Toast
    
    Admin->>Sidebar: Click "Partners" in admin menu
    Sidebar->>AdminPage: Load /admin/partners
    AdminPage->>DB: Fetch partners (is_active=true)
    DB->>AdminPage: Return partners list
    AdminPage->>Admin: Display table
    
    Admin->>AdminPage: Click "Add Partner"
    AdminPage->>Admin: Show create dialog
    Admin->>AdminPage: Fill form (name, category, tags, etc.)
    AdminPage->>DB: INSERT into partners
    DB->>AdminPage: Return new partner
    AdminPage->>Toast: Show success message
    AdminPage->>DB: Refetch partners list
    
    Admin->>AdminPage: Click "Edit" on partner
    AdminPage->>Admin: Show edit dialog (prefilled)
    Admin->>AdminPage: Update description
    AdminPage->>DB: UPDATE partners SET description=...
    DB->>AdminPage: Confirm update
    AdminPage->>Toast: Show success message
```

**Steps:**
1. Admin navigates to `/admin/partners`
2. `usePartners` hook fetches all active partners
3. Partners displayed in `PartnerAdminTable` component
4. Admin actions:
   - **Add Partner**: Opens `PartnerCreateDialog`
   - **Edit Partner**: Opens `PartnerEditDialog` with prefilled data
   - **Delete Partner**: Opens `PartnerDeleteDialog` confirmation
   - **Bulk Import**: Opens `PartnerBulkImport` with CSV upload
   - **Veto Queue**: View partners flagged for manual review
5. All mutations use React Query hooks with optimistic updates
6. Toast notifications confirm success/failure
7. Table automatically refetches after mutations

---

### Journey 4: Admin Customizing Design System

```mermaid
sequenceDiagram
    actor Admin
    participant Page
    participant Provider
    participant DB
    participant Toast
    
    Admin->>Page: Navigate to /admin/design-system
    Page->>Provider: Load current design tokens
    Provider->>DB: Fetch from design_tokens table
    DB->>Provider: Return tokens JSON
    Provider->>Page: Render color pickers
    
    Admin->>Page: Adjust primary color (HSL sliders)
    Page->>Provider: Update local state
    Provider->>Page: Apply CSS variables to :root
    Page->>Admin: Live preview updates
    
    Admin->>Page: Click "Save Changes"
    Page->>Provider: Check has admin role
    Provider->>DB: Check user_roles for admin/superadmin
    DB->>Provider: Confirm role exists
    Provider->>DB: UPDATE design_tokens SET tokens=...
    DB->>Provider: Confirm save
    Provider->>Toast: Show "Design system updated"
    Provider->>Page: Clear hasChanges flag
```

**Steps:**
1. Admin navigates to `/admin/design-system`
2. `DesignSystemProvider` fetches current tokens from DB
3. Page renders interactive controls:
   - HSL color pickers for primary, secondary, accent, etc.
   - Typography selectors
   - Spacing/radius editors
4. Admin adjusts values → changes reflected instantly via CSS variables
5. Click "Save Changes"
6. System performs pre-flight checks:
   - Verify admin role loaded (`useDashboardAuth`)
   - Wait if `authLoading` is true
7. Retry logic (up to 3 attempts) if roles not yet loaded
8. On success:
   - Tokens saved to `design_tokens` table
   - CSS variables regenerated
   - Toast confirmation shown
9. Changes apply globally across all themes

**Recent Fix (2025-11-13):**
- Added role verification before save to prevent race conditions
- Implemented retry mechanism with 1-second delays
- Enhanced error messages for permission failures
- Disabled save button during auth loading

---

### Journey 5: User Viewing Dashboard

```mermaid
sequenceDiagram
    actor User
    participant Page
    participant Hooks
    participant DB
    
    User->>Page: Navigate to /home
    Page->>Hooks: useBentoLayout('/home')
    Hooks->>DB: Fetch bento_layout WHERE page_route='/home' AND is_active=true
    DB->>Hooks: Return 10 components
    Hooks->>Page: Render BentoGridPreview
    
    par Fetch Featured Reports
        Page->>DB: useFeaturedReports()
        DB->>Page: Return is_featured=true reports
    and Fetch Recent Reports
        Page->>DB: useReports() with limit=5
        DB->>Page: Return user's recent reports
    and Fetch Partners
        Page->>DB: usePartners() with limit=8
        DB->>Page: Return active partners
    and Fetch Featured Content
        Page->>DB: useFeaturedContent()
        DB->>Page: Return active featured content
    end
    
    Page->>User: Display complete dashboard
```

**Steps:**
1. User navigates to `/home` (Dashboard)
2. `DashboardPage` component loads
3. Fetches bento layout configuration for `/home` route
4. Each bento component loads its data in parallel:
   - **Featured Reports**: Sticky and featured reports
   - **Recent Reports**: User's 5 most recent reports
   - **Quick Actions**: Navigation shortcuts
   - **Partners**: Technology partner directory preview
   - **Featured Content**: Admin-curated content
   - **Video Guide**: Tutorial videos
   - **Analytics**: Usage statistics (admins only)
5. Components render in grid layout (responsive)
6. User can click tiles to navigate to detail pages

---

## Admin Guide

### Accessing Admin Panel

**Requirements:**
- User account with `admin` or `superadmin` role in `user_roles` table
- Active status (`user_profiles.status = 'active'`)

**Admin Navigation:**
Admin menu items appear in sidebar only for users with admin privileges. Use `useRequireAdmin` hook to protect routes.

**Protected Routes:**
- `/admin/settings` - System configuration
- `/admin/users` - User management
- `/admin/partners` - Partner directory
- `/admin/report-types` - Report type configuration
- `/admin/custom-wizards` - Wizard marketplace
- `/admin/design-system` - Theme customization
- `/admin/bento-management` - Dashboard layout
- `/admin/prompts` - Control frame templates
- `/admin/reference-sources` - Research sources
- `/admin/advertisements` - Ad campaigns
- `/admin/featured-content` - Featured content
- `/admin/analytics` - System analytics
- `/admin/report-costs` - Credit pricing

---

### User Management

**Location:** `/admin/users`

#### Viewing Users
- Table displays all users with email, company, status, role, credits
- Filter by status: All, Active, Pending, Suspended
- Search by email or company name

#### Approving New Users
1. Navigate to `/admin/users`
2. Click "Pending" tab
3. Review user details
4. Click "Approve" to set `status = 'active'`
5. User receives email notification (if configured)

#### Managing Credits
1. Select user from table
2. Click "Manage Credits" button
3. Choose action:
   - **Add Credits**: Increment by amount
   - **Set Credits**: Override to exact amount
   - **Reset Credits**: Set to default (10)
4. Changes apply immediately

#### Assigning Roles
1. Select user from table
2. Click "Edit Roles" button
3. Toggle roles:
   - **User**: Default role (read access)
   - **Admin**: Full admin panel access
   - **Superadmin**: System-level permissions
4. Save changes
5. User's access updates on next page load

#### Bulk Operations
- **Bulk Credit Add**: Add credits to multiple users
- **Bulk Status Update**: Activate/suspend multiple accounts
- **Export Users**: Download CSV of user data

---

### Partner Management

**Location:** `/admin/partners`

#### Adding Partners
1. Click "Add Partner" button
2. Fill required fields:
   - Name
   - Category (dropdown: Consulting, Software, Services, etc.)
   - Description (Markdown supported)
   - Website URL
   - Logo URL (upload to `partner-logos` bucket first)
3. Add tags (technology keywords for search)
4. Optional:
   - Check "Sponsored" for paid promotions
   - Set "Engagement Score" for sorting priority
5. Click "Create Partner"

#### Bulk Import
1. Click "Bulk Import" button
2. Download CSV template
3. Fill template with partner data
4. Upload completed CSV
5. Review import preview
6. Confirm import
7. Partners added to veto queue if `manual_veto_required = true`

#### Veto Queue
Partners imported from external sources require manual review:
1. Navigate to "Veto Queue" tab
2. Review partner details
3. Actions:
   - **Approve**: Set `manual_veto_required = false`
   - **Edit**: Modify details before approval
   - **Reject**: Set `is_active = false` and add `hidden_reason`

#### Partner Weighting
Adjust scoring algorithm for partner recommendations:
1. Click "Weighting Settings" button
2. Adjust sliders:
   - **Tag Match Weight**: Relevance to search query
   - **Engagement Weight**: User activity metrics
   - **Tier Boost Weight**: Sponsored/verified partners
   - **Evidence Weight**: Number of references
   - **Freshness Weight**: Recently active partners
3. Save changes
4. New weights apply to next search

---

### Report Type Management

**Location:** `/admin/report-types`

#### Creating Report Types
1. Click "Add Report Type" button
2. Enter:
   - Name (e.g., "Technology Assessment")
   - Description (purpose and use cases)
3. Configure chart colors:
   - Primary palette (10 colors in HSL format)
   - Gradients (optional)
   - Toggle "Use Gradients" for visual effects
4. Save report type

#### Managing Assets
Each report type can have custom imagery:
1. In report types table, locate "Asset" column
2. Click "Gen/Regen" to generate AI image
3. Or manually upload to `report_type_assets` table
4. Images used in report headers and previews

#### Chart Configuration
Customize color schemes per report type:
```json
{
  "colors": [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    ...
  ],
  "gradients": [
    "linear-gradient(135deg, hsl(221, 83%, 53%), hsl(221, 83%, 73%))"
  ],
  "useGradients": true
}
```

---

### Custom Wizard Management

**Location:** `/admin/custom-wizards`

#### Creating Wizards
1. Click "Generate Wizard" for AI-assisted creation, or
2. Click "Create Wizard" for manual creation
3. Configure:
   - Name and description
   - Wizard type (dropdown)
   - Practice area and technology filters
   - Icon (Lucide icon picker)
   - Tags (for search)
4. Build form schema:
   - Add sections
   - Add fields (text, textarea, select, checkbox, etc.)
   - Set field visibility conditions
   - Configure validation rules
5. Write system prompt (AI instructions for report generation)
6. Set visibility:
   - `is_active`: Accessible in wizard list
   - `is_published`: Public availability
   - `is_featured`: Highlighted on dashboard

#### Wizard Schema Example
```json
{
  "sections": [
    {
      "title": "Basic Information",
      "fields": [
        {
          "id": "project_name",
          "type": "text",
          "label": "Project Name",
          "required": true,
          "placeholder": "Enter project name"
        },
        {
          "id": "technology",
          "type": "select",
          "label": "Technology Stack",
          "options": ["React", "Vue", "Angular"],
          "required": true
        },
        {
          "id": "advanced_mode",
          "type": "checkbox",
          "label": "Enable Advanced Options"
        },
        {
          "id": "deployment_target",
          "type": "select",
          "label": "Deployment Target",
          "options": ["AWS", "Azure", "GCP"],
          "condition": {
            "field": "advanced_mode",
            "operator": "equals",
            "value": true
          }
        }
      ]
    }
  ]
}
```

#### Publishing to Marketplace
1. Set `is_published = true`
2. Optionally feature on dashboard (`is_featured = true`)
3. Set `featured_order` for sort position
4. Wizard appears in `/reports/new` wizard selector

---

### Design System Customization

**Location:** `/admin/design-system`

#### Color Tokens
Use HSL format for all colors:
- **Hue (H)**: 0-360 (color wheel position)
- **Saturation (S)**: 0-100% (color intensity)
- **Lightness (L)**: 0-100% (brightness)

**Primary Colors:**
- `primary`: Main brand color (buttons, links, focus states)
- `primary-foreground`: Text on primary backgrounds
- `secondary`: Complementary color (hover states, accents)
- `secondary-foreground`: Text on secondary backgrounds
- `accent`: Highlight color (badges, tags, notifications)
- `accent-foreground`: Text on accent backgrounds

**Neutral Colors:**
- `background`: Page background
- `foreground`: Default text color
- `card`: Card/panel background
- `card-foreground`: Text on cards
- `muted`: Subtle background (disabled states, placeholders)
- `muted-foreground`: Subtle text
- `border`: Border color
- `input`: Input field borders
- `ring`: Focus ring color

**Semantic Colors:**
- `destructive`: Error/danger states
- `destructive-foreground`: Text on destructive backgrounds

**Chart Colors:**
- `chart-1` through `chart-10`: Data visualization palette

#### Typography
- **Font Families**: Sans-serif (body), Monospace (code)
- **Font Sizes**: xs, sm, base, lg, xl, 2xl, 3xl, 4xl
- **Font Weights**: 300 (light), 400 (normal), 500 (medium), 600 (semibold), 700 (bold)
- **Line Heights**: Relative to font size (1.25 to 1.75)

#### Spacing Scale
Based on 0.25rem (4px) increments:
- `0`: 0
- `1`: 0.25rem (4px)
- `2`: 0.5rem (8px)
- `4`: 1rem (16px)
- `8`: 2rem (32px)
- `16`: 4rem (64px)

#### Border Radius
- `none`: 0
- `sm`: 0.125rem
- `base`: 0.25rem
- `md`: 0.375rem
- `lg`: 0.5rem
- `xl`: 0.75rem
- `2xl`: 1rem
- `full`: 9999px (pills)

#### Shadows
- `sm`: Subtle elevation
- `base`: Default elevation
- `md`: Moderate elevation
- `lg`: High elevation
- `xl`: Maximum elevation

#### Making Changes
1. Adjust values using interactive controls
2. Preview updates in real-time (applies to current page)
3. Click "Save Changes" when satisfied
4. Tokens saved to database and applied globally
5. All users see updated theme on next page load

**Important:** Changes affect ALL users immediately. Test in staging environment first.

---

### Bento Dashboard Management

**Location:** `/admin/bento-management`

#### Dashboard Layout System
The dashboard uses a **bento-style grid layout** with 10 configurable components:

1. **Featured Reports** (1x1) - Sticky and featured reports
2. **Recent Reports** (2x1) - User's latest reports
3. **Quick Actions** (1x1) - Navigation shortcuts
4. **Partners** (2x1) - Partner directory preview
5. **Featured Content** (2x1) - Admin-curated content
6. **Video Guide** (1x1) - Tutorial video
7. **Analytics** (1x1) - System metrics (admins only)
8. **Custom Component 1** (1x1) - Reserved for future use
9. **Custom Component 2** (1x1) - Reserved for future use
10. **Custom Component 3** (2x1) - Reserved for future use

#### Editing Layout
1. Toggle "Edit Mode" to enable drag-and-drop
2. Drag tiles to reorder (updates `display_order`)
3. Click tile to open settings dialog:
   - Change label and description
   - Upload background image/video
   - Toggle `is_active` to show/hide
   - Adjust `grid_span` (e.g., `col-span-2 row-span-1`)
4. Click "Save Order" to persist changes
5. Exit edit mode

#### Managing Images
- Upload to `bento-images` storage bucket
- Recommended size: 1200x800px
- Formats: JPG, PNG, WebP
- Alt text required for accessibility

#### Creating Custom Components
Add new components to the library:
1. Navigate to `/admin/component-library`
2. Click "Add Component"
3. Configure:
   - Name and description
   - Component type (visualization, data, navigation, etc.)
   - JSON schema (defines props and data structure)
   - Preview data (for testing)
4. Save component
5. Add to bento layout via "Add Component" in bento management

#### Layout Templates
Save and restore layout configurations:
1. Click "Save as Template" in bento management
2. Enter template name and description
3. Template saved to `layout_templates` table
4. Restore via "Load Template" → select from list

---

### Prompt Management

**Location:** `/admin/prompts`

#### Control Frame Templates
Control frames are system prompts that guide AI report generation.

**Structure:**
- **Name**: Template identifier (e.g., "Standard Technology Report")
- **Version**: Semantic version (e.g., "2.1.0")
- **Description**: Purpose and use cases
- **Content**: Full system prompt (Markdown supported)
- **Detail Level**: Target detail level (minimal, standard, comprehensive)
- **RUBE Settings**:
  - `rube_required`: Force external research
  - `enable_rube_fallback`: Allow research on demand
  - `max_rube_insights`: Limit research results (1-50)

**Creating Prompts:**
1. Click "Add Template"
2. Write system prompt with placeholders:
   - `{{report_type}}`: Replaced with report type name
   - `{{user_input}}`: Replaced with wizard form data
   - `{{context_bundles}}`: Replaced with research results
3. Configure RUBE (external research) settings
4. Test with sample report generation
5. Activate when ready (`is_active = true`)

**Prompt Experiments:**
A/B test different prompt versions:
1. Navigate to `/admin/prompt-experiments`
2. Click "Create Experiment"
3. Configure:
   - Experiment name
   - Control prompt (current version)
   - Variant prompt (new version)
   - Traffic split (default 50/50)
   - Report type filter (optional)
4. Start experiment
5. Monitor quality scores:
   - `control_avg_score` vs `variant_avg_score`
   - Chart count, word count, generation time
6. Declare winner or conclude experiment
7. Promote winning prompt to production

---

### Advertisement Management

**Location:** `/admin/advertisements`

#### Creating Ad Campaigns
1. Click "Add Advertisement"
2. Fill campaign details:
   - **Name**: Internal campaign identifier
   - **Title**: Ad headline (50 char max)
   - **Description**: Ad copy (150 char max)
   - **Image URL**: Creative asset (1200x628px recommended)
   - **Link URL**: Click destination
   - **Placement**: Where ad appears (sidebar, report-footer, etc.)
   - **Status**: `draft`, `active`, `paused`, `completed`
   - **Date Range**: `starts_at` and `ends_at` timestamps
   - **Budget**: `spend` allocation (informational only)
3. Save draft or activate immediately

#### Monitoring Performance
- **Impressions**: Number of times ad displayed
- **Clicks**: Number of click-throughs
- **CTR**: Click-through rate (clicks / impressions)
- Tracked via `analytics_event` table:
  - `event = 'ad_impression'`
  - `event = 'ad_click'`

#### Ad Placements
Available placements:
- `sidebar`: Right sidebar on report pages
- `report-footer`: Below report content
- `dashboard-hero`: Dashboard featured tile
- `wizard-completion`: After report generation

#### Managing Active Campaigns
- Pause ads anytime (set `status = 'paused'`)
- Resume paused ads (set `status = 'active'`)
- Complete finished campaigns (set `status = 'completed'`)
- Delete drafts only (active/completed ads preserved for analytics)

---

### Reference Sources Management

**Location:** `/admin/reference-sources`

#### Trusted Research Sources
Configure domains for external research enrichment (RUBE system):

1. Click "Add Source"
2. Enter:
   - **Name**: Source display name
   - **Domain**: Website domain (e.g., "gartner.com")
   - **Description**: Source credibility and focus
   - **Tags**: Related technologies/domains
   - **Priority**: Higher = preferred in search results (0-100)
   - **Auto Include**: Always include in searches
3. Save source

#### Source Priority
Priority affects search result ranking:
- **90-100**: Primary sources (official docs, industry standards)
- **70-89**: Secondary sources (analyst reports, whitepapers)
- **50-69**: Tertiary sources (blogs, forums)
- **0-49**: Background sources (general reference)

#### Managing Active Sources
- Deactivate unreliable sources (`is_active = false`)
- Update descriptions as source credibility changes
- Add new sources as they emerge
- Remove outdated or offline sources

---

### Analytics Dashboard

**Location:** `/admin/analytics`

#### Key Metrics
- **Total Users**: Active user count
- **Total Reports**: Generated reports
- **Average Quality Score**: Across all reports
- **Credit Usage**: Total credits consumed
- **Partner Views**: Partner directory traffic
- **Ad Performance**: Campaign impressions and clicks

#### Report Quality Trends
Chart showing quality scores over time:
- Filters: Date range, report type, detail level
- Metrics: Completeness, depth, visualization, freshness
- Identifies prompt improvements needed

#### User Activity
Track user engagement:
- Active users (last 7/30 days)
- Reports per user
- Credit consumption rate
- Popular report types

#### System Health
Monitor system performance:
- Average report generation time
- Error rates by edge function
- Database query performance
- Storage usage

---

### Report Cost Management

**Location:** `/admin/report-costs`

#### Credit Pricing
Configure credit costs per report type and detail level:

| Report Type | Detail Level | Base Credits | RUBE per Insight |
|-------------|--------------|--------------|------------------|
| Technology | Minimal | 1 | 0.05 |
| Technology | Standard | 2 | 0.1 |
| Technology | Comprehensive | 4 | 0.15 |
| Vendor | Minimal | 1 | 0.05 |
| Practice | Standard | 3 | 0.1 |

#### Editing Costs
1. Click "Edit" on cost row
2. Adjust:
   - **Base Credits**: Flat cost for report
   - **RUBE per Insight**: Cost per external research result
3. Toggle "Enabled" to activate pricing
4. Save changes
5. New costs apply to future reports

#### Cost Calculation
Total cost = `base_credits + (rube_insights_count * rube_per_insight_credits)`

Example:
- Technology Report (Standard) = 2 credits
- 8 RUBE insights @ 0.1 credits each = 0.8 credits
- **Total: 2.8 credits** (rounded to 3)

---

## Security & Authentication

### Authentication Flow

**Lovable Cloud (Supabase) Auth:**
- Email/password authentication
- No social providers configured (can be added via admin settings)
- Auto-confirm email enabled for non-production environments
- Session management via JWT tokens

### Role-Based Access Control (RBAC)

**Enum Type:**
```sql
CREATE TYPE public.app_role AS ENUM ('admin', 'superadmin', 'user');
```

**User Roles Table:**
```sql
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
```

**Security Definer Function:**
```sql
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;
```

**Why SECURITY DEFINER?**
- Prevents recursive RLS policy evaluation
- Executes with elevated privileges (bypasses RLS on `user_roles`)
- Required to avoid infinite loops in policy checks

### Row-Level Security (RLS) Policies

**General Pattern:**
```sql
-- Admins can manage all records
CREATE POLICY "Admins can manage X"
ON public.table_name
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'superadmin'));

-- Users can view their own records
CREATE POLICY "Users can view own X"
ON public.table_name
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Block pending users
CREATE POLICY "Block pending users"
ON public.table_name
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles
    WHERE user_id = auth.uid()
      AND status = 'active'
  )
);
```

### Protected Routes

**Frontend Protection:**
```typescript
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

export default function AdminPage() {
  const { isAdmin, loading } = useRequireAdmin();

  if (loading) return <LoadingSpinner />;
  if (!isAdmin) return null; // Redirects to /home

  return <AdminInterface />;
}
```

**Backend Protection:**
Edge functions automatically validate JWT tokens. For admin-only functions:
```typescript
// In edge function
const authHeader = req.headers.get('Authorization');
if (!authHeader) return new Response('Unauthorized', { status: 401 });

const token = authHeader.replace('Bearer ', '');
const { data: { user }, error } = await supabaseClient.auth.getUser(token);
if (error || !user) return new Response('Unauthorized', { status: 401 });

// Check admin role
const { data: roles } = await supabaseClient
  .from('user_roles')
  .select('role')
  .eq('user_id', user.id)
  .in('role', ['admin', 'superadmin']);

if (!roles || roles.length === 0) {
  return new Response('Forbidden', { status: 403 });
}
```

### Multi-Tenancy

**Tenant Isolation:**
- `tenant_id` column on `report`, `dashboard`, and `report_context_bundle` tables
- `NULL` tenant_id = globally visible
- Non-null tenant_id = scoped to specific user/organization

**RLS Policy Example:**
```sql
CREATE POLICY "Users can view tenant-scoped reports"
ON public.report
FOR SELECT
TO authenticated
USING (
  tenant_id IS NULL  -- Global reports
  OR tenant_id = auth.uid()  -- User's tenant
  OR has_role(auth.uid(), 'admin')  -- Admins see all
);
```

### Token Management

**Credit System:**
- Each user has `user_tokens` record
- `tokens_remaining`: Current balance
- `tokens_total`: Lifetime credits issued
- `deduct_user_token()` function atomically decrements balance
- Returns `false` if insufficient credits

**Token Deduction Flow:**
1. User submits report generation request
2. Edge function checks `tokens_remaining > 0`
3. If insufficient, return 402 Payment Required
4. Generate report
5. Call `deduct_user_token(user_id)`
6. Update `report.credits_used` field

---

## Performance Optimizations

### React Query Caching

**Query Keys:**
All data fetching hooks use standardized query keys:
```typescript
// Reports
['reports'] // All reports
['reports', slug] // Single report
['reports', 'featured'] // Featured reports

// Partners
['partners'] // All partners
['partners', id] // Single partner
['partners', 'search', query] // Search results

// Users
['users'] // All users
['users', userId] // Single user
['user-roles', userId] // User roles

// Design tokens
['design-tokens'] // Current theme
['design-tokens', name] // Specific token set

// Bento layout
['bento-layout', route] // Layout for route
['layout-templates'] // Saved templates
```

**Cache Configuration:**
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});
```

**Optimistic Updates:**
Mutations immediately update cache before server confirms:
```typescript
const mutation = useMutation({
  mutationFn: updateReport,
  onMutate: async (newData) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries(['reports', slug]);
    
    // Snapshot previous value
    const previous = queryClient.getQueryData(['reports', slug]);
    
    // Optimistically update cache
    queryClient.setQueryData(['reports', slug], newData);
    
    return { previous };
  },
  onError: (err, newData, context) => {
    // Rollback on error
    queryClient.setQueryData(['reports', slug], context.previous);
  },
  onSettled: () => {
    // Refetch to ensure sync
    queryClient.invalidateQueries(['reports', slug]);
  },
});
```

### Database Indexes

**Performance-Critical Indexes:**
```sql
-- Reports
CREATE INDEX idx_report_user_id ON public.report(user_id);
CREATE INDEX idx_report_tenant_id ON public.report(tenant_id);
CREATE INDEX idx_report_slug ON public.report(slug);
CREATE INDEX idx_report_status ON public.report(status);
CREATE INDEX idx_report_created_at ON public.report(created_at DESC);

-- Partners
CREATE INDEX idx_partners_tags ON public.partners USING GIN(tags);
CREATE INDEX idx_partners_category ON public.partners(category);
CREATE INDEX idx_partners_is_active ON public.partners(is_active);

-- Analytics
CREATE INDEX idx_analytics_user_id ON public.analytics_event(user_id);
CREATE INDEX idx_analytics_event ON public.analytics_event(event);
CREATE INDEX idx_analytics_created_at ON public.analytics_event(created_at DESC);

-- User Roles
CREATE INDEX idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);

-- Custom Wizards
CREATE INDEX idx_custom_wizards_slug ON public.custom_wizards(slug);
CREATE INDEX idx_custom_wizards_is_published ON public.custom_wizards(is_published);
CREATE INDEX idx_custom_wizards_tags ON public.custom_wizards USING GIN(tags);
```

### Edge Function Optimization

**Connection Pooling:**
```typescript
import { createClient } from '@supabase/supabase-js';

// Reuse client across function invocations
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false },
});
```

**Streaming Responses:**
Large reports stream chunks to reduce initial latency:
```typescript
const stream = new ReadableStream({
  async start(controller) {
    for await (const chunk of aiResponse) {
      controller.enqueue(new TextEncoder().encode(chunk));
    }
    controller.close();
  },
});

return new Response(stream, {
  headers: { 'Content-Type': 'text/event-stream' },
});
```

### Asset Optimization

**Image Guidelines:**
- Use WebP format for smaller file sizes
- Lazy load images below the fold
- Serve responsive images via `srcset`
- Compress images before upload (target <200KB)

**Storage Buckets:**
- `partner-logos`: Partner branding (max 500KB)
- `app-assets`: General imagery (max 2MB)
- `videos`: Tutorial videos (max 50MB)
- `featured-content`: Dashboard media (max 5MB)
- `bento-images`: Dashboard backgrounds (max 1MB)

### Code Splitting

**Route-Based Splitting:**
```typescript
const AdminUsers = lazy(() => import('@/pages/AdminUsers'));
const AdminPartners = lazy(() => import('@/pages/AdminPartners'));
const ReportWizard = lazy(() => import('@/pages/ReportWizard'));

// Routes automatically code-split
<Route path="/admin/users" element={<AdminUsers />} />
```

**Component-Level Splitting:**
```typescript
// Heavy components loaded on-demand
const ChartRenderer = lazy(() => import('@/components/ChartRenderer'));
const VideoPlayer = lazy(() => import('@/components/VideoPlayer'));
```

---

## Recent Improvements

### Loading Screen Fix (2025-11-13)

**Issue:**
Auth events (`TOKEN_REFRESHED`, `SIGNED_IN`, `SIGNED_OUT`) triggered `handleSessionChange()` without clearing loading state, causing infinite loading screens.

**Solution:**
Added `setLoading(false)` after all `handleSessionChange()` calls in `src/features/dashboards/auth/index.tsx`:

```typescript
// Before (buggy)
if (!nextSession) {
  await handleSessionChange(null);
  // Missing setLoading(false)
} else {
  await handleSessionChange(nextSession);
  // Missing setLoading(false)
}

// After (fixed)
if (!nextSession) {
  await handleSessionChange(null);
  setLoading(false);
} else {
  await handleSessionChange(nextSession);
  setLoading(false);
}
```

**Impact:**
- Loading screen now always clears after auth events
- Users no longer stuck on "Loading your workspace..."
- Token refresh no longer blocks UI

---

### Design System Save Race Condition (2025-11-13)

**Issue:**
Design system saves failed silently during token refresh:
1. User clicks "Save Changes"
2. Simultaneous `SIGNED_IN` event fires
3. Roles array temporarily empty during refresh
4. RLS policy rejects save (no admin role detected)
5. Changes lost, user sees generic error

**Solution:**
Implemented pre-flight role verification with retry logic in `src/pages/AdminDesignSystem.tsx`:

```typescript
const handleSaveWithRetry = async () => {
  const maxRetries = 3;
  let attempt = 0;
  
  while (attempt < maxRetries) {
    try {
      const { roles, authLoading } = useDashboardAuth();
      
      // Wait if roles still loading
      if ((roles.length === 0 || authLoading) && attempt < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        attempt++;
        continue;
      }
      
      // Verify admin access
      const hasAdminAccess = roles.includes('admin') || roles.includes('superadmin');
      if (!hasAdminAccess) {
        toast.error("Admin privileges required");
        return;
      }
      
      // Proceed with save
      await saveTokens();
      toast.success("Design system updated successfully");
      return;
    } catch (err) {
      attempt++;
      if (attempt >= maxRetries) {
        toast.error("Failed to save. Please refresh and try again.");
      }
    }
  }
};
```

**Additional Improvements:**
- Disabled save button during `authLoading`
- Added "Authenticating..." alert banner
- Enhanced error messages with specific permission failures
- Applied same fixes to bento layout hooks

**Impact:**
- Design changes no longer lost during auth events
- Clear feedback when roles not yet loaded
- Automatic retry eliminates false negatives
- User sees explicit error if lacking permissions

---

### Bento Layout Permission Errors (2025-11-13)

**Issue:**
Bento layout save operations failed with cryptic error codes when RLS policies rejected mutations.

**Solution:**
Enhanced error handling in `src/features/bento-layout/hooks.ts`:

```typescript
// Detect RLS policy violations
if (error.code === '42501') {
  toast.error(
    "Permission denied. Admin privileges required to modify dashboard layout."
  );
} else {
  toast.error(`Failed to update layout: ${error.message}`);
}
```

**Impact:**
- Clear error messages for permission failures
- Users understand why operations fail
- Admins can troubleshoot role issues faster

---

## Troubleshooting

### Common Issues

#### 1. User Stuck on "Loading your workspace..."

**Symptoms:**
- Loading spinner never disappears
- Console shows repeated auth events
- Page refresh doesn't help

**Diagnosis:**
```typescript
// Check auth context state
const { loading, session, error } = useDashboardAuth();
console.log({ loading, session, error });
```

**Solutions:**
- Clear browser cache and cookies
- Check for JavaScript errors in console
- Verify `handleSessionChange()` completes successfully
- Ensure `setLoading(false)` called in all code paths

---

#### 2. Design Changes Not Saving

**Symptoms:**
- Click "Save Changes" → success toast
- Refresh page → changes reverted
- No error messages shown

**Diagnosis:**
```sql
-- Check user roles
SELECT * FROM user_roles WHERE user_id = 'USER_UUID';

-- Check design_tokens table permissions
SELECT has_role('USER_UUID'::uuid, 'admin'::app_role);

-- Review RLS policies
SELECT * FROM pg_policies WHERE tablename = 'design_tokens';
```

**Solutions:**
- Verify user has `admin` or `superadmin` role
- Check `authLoading` state before save attempts
- Review console for RLS policy rejection errors
- Wait 2-3 seconds after login before making changes

---

#### 3. Reports Not Appearing in List

**Symptoms:**
- Report generation succeeds
- Redirects to report view page
- Report missing from `/reports` list

**Diagnosis:**
```sql
-- Check report exists
SELECT id, slug, title, status, tenant_id, is_confidential
FROM report
WHERE slug = 'REPORT_SLUG';

-- Verify RLS policy allows viewing
SELECT * FROM report
WHERE slug = 'REPORT_SLUG'
  AND (
    tenant_id IS NULL
    OR tenant_id = auth.uid()
    OR is_confidential = false
  );
```

**Solutions:**
- Ensure report `status = 'published'`
- Check `tenant_id` matches current user (or is NULL)
- Verify `is_confidential = false` or user is owner
- Clear React Query cache: `queryClient.invalidateQueries(['reports'])`

---

#### 4. Partner Search Returns No Results

**Symptoms:**
- Partners visible in admin panel
- Search on `/partners` returns empty
- Filter by category shows nothing

**Diagnosis:**
```sql
-- Check partner visibility
SELECT id, name, is_active, hidden, manual_veto_required
FROM partners
WHERE name ILIKE '%SEARCH_TERM%';

-- Verify RLS policies
SELECT * FROM partners
WHERE is_active = true
  AND hidden = false;
```

**Solutions:**
- Ensure partners have `is_active = true`
- Check `hidden = false`
- Approve partners in veto queue (`manual_veto_required = false`)
- Verify user status is `active` (not `pending`)

---

#### 5. Admin Menu Not Visible

**Symptoms:**
- User should have admin access
- Admin menu items missing from sidebar
- Redirected to `/home` when accessing admin routes

**Diagnosis:**
```sql
-- Verify user roles
SELECT ur.role, up.status
FROM user_roles ur
JOIN user_profiles up ON up.user_id = ur.user_id
WHERE ur.user_id = 'USER_UUID';
```

**Solutions:**
- Add role via admin panel: `/admin/users`
- Ensure `user_profiles.status = 'active'`
- Clear browser cache and re-login
- Check `useRequireAdmin` hook returns `isAdmin = true`

---

#### 6. Edge Function Timeout

**Symptoms:**
- Report generation fails after 30 seconds
- Console error: "Function execution timed out"
- Partial report content saved

**Diagnosis:**
```typescript
// Check edge function logs
// Navigate to: Lovable Cloud → Functions → [function-name] → Logs
```

**Solutions:**
- Reduce `max_rube_insights` for faster generation
- Use `minimal` detail level instead of `comprehensive`
- Optimize system prompt (remove unnecessary instructions)
- Enable streaming responses to send partial results
- Check external API timeouts (AI provider, research APIs)

---

#### 7. Images Not Loading

**Symptoms:**
- Broken image icons
- 404 errors in network tab
- Images show in admin panel but not frontend

**Diagnosis:**
```sql
-- Check image URLs
SELECT image_url FROM report_type_assets WHERE report_type = 'TYPE';
SELECT logo_url FROM partners WHERE id = 'PARTNER_UUID';

-- Verify storage bucket permissions
SELECT * FROM storage.buckets WHERE name = 'BUCKET_NAME';
```

**Solutions:**
- Ensure images uploaded to correct bucket
- Verify bucket is public (`public = true`)
- Check file path format: `BUCKET_NAME/folder/filename.ext`
- Use full URL: `https://PROJECT_ID.supabase.co/storage/v1/object/public/...`
- Regenerate image assets via admin panel

---

#### 8. Wizard Form Not Submitting

**Symptoms:**
- Click "Generate Report" → nothing happens
- No error message shown
- Console shows validation errors

**Diagnosis:**
```typescript
// Check form validation state
const { formState: { errors } } = useForm();
console.log('Form errors:', errors);
```

**Solutions:**
- Fill all required fields (marked with *)
- Check conditional field dependencies
- Verify wizard schema has valid `form_schema` JSON
- Review browser console for validation errors
- Clear form and retry (`reset()` function)

---

### Debug Checklist

When investigating issues:

1. **Check Browser Console**
   - JavaScript errors
   - Network request failures
   - React Query cache state

2. **Review Edge Function Logs**
   - Lovable Cloud → Functions → Logs
   - Filter by function name and time range
   - Look for error stack traces

3. **Query Database Directly**
   ```sql
   -- Check user status
   SELECT * FROM user_profiles WHERE email = 'USER_EMAIL';
   
   -- Verify roles
   SELECT * FROM user_roles WHERE user_id = 'USER_UUID';
   
   -- Review recent reports
   SELECT slug, title, status, created_at
   FROM report
   WHERE user_id = 'USER_UUID'
   ORDER BY created_at DESC
   LIMIT 10;
   ```

4. **Verify RLS Policies**
   ```sql
   -- List all policies for a table
   SELECT * FROM pg_policies WHERE tablename = 'TABLE_NAME';
   
   -- Test policy evaluation
   SET LOCAL role = 'authenticated';
   SET LOCAL request.jwt.claims.sub = 'USER_UUID';
   SELECT * FROM table_name; -- Should respect RLS
   ```

5. **Clear Caches**
   - Browser cache (Ctrl+Shift+Delete)
   - React Query cache (`queryClient.clear()`)
   - Service worker cache (Application tab → Clear storage)

6. **Test in Incognito Mode**
   - Eliminates browser extension interference
   - Fresh session without cached credentials
   - Isolates persistent storage issues

---

### Getting Help

**Internal Resources:**
- `docs/` folder for detailed documentation
- `motherofalltools.md` for comprehensive system overview
- Edge function source code in `supabase/functions/`

**External Resources:**
- Lovable Cloud documentation: [docs.lovable.dev](https://docs.lovable.dev)
- Supabase documentation: [supabase.com/docs](https://supabase.com/docs)
- React Query documentation: [tanstack.com/query](https://tanstack.com/query/latest)

**Support Channels:**
- Open GitHub issue with reproduction steps
- Contact system administrators
- Review recent pull requests for related changes

---

## Appendix

### API Endpoints

**Edge Functions:**
- `/build` - Generate report from wizard form data
- `/c1` - Advanced AI report generation with tool calling
- `/enrich-context` - Fetch external research (RUBE)
- `/execute-tool` - Run individual AI tools
- `/admin-users` - User management operations
- `/partner-health` - Partner directory scoring
- `/export-pdf` - Report PDF generation
- `/email-summary` - Send report email notifications
- `/track` - Analytics event tracking

### Environment Variables

**Frontend (Vite):**
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY`: Public anon key
- `VITE_SUPABASE_PROJECT_ID`: Project identifier

**Edge Functions:**
- `SUPABASE_URL`: Database connection URL
- `SUPABASE_SERVICE_ROLE_KEY`: Admin key (full permissions)
- `SUPABASE_ANON_KEY`: Public key (RLS enforced)
- `OPENAI_API_KEY`: OpenAI API access
- `THESYS_API_KEY`: Thesys AI platform
- `PERPLEXITY_API_KEY`: Perplexity research API
- `TAVILY_API_KEY`: Tavily search API
- `FIRECRAWL_API_KEY`: Web scraping API
- `RESEND_API_KEY`: Email delivery service

### Keyboard Shortcuts

**Global:**
- `Ctrl/Cmd + K`: Open command palette
- `Ctrl/Cmd + /`: Toggle sidebar
- `Ctrl/Cmd + B`: Toggle theme (light/dark)

**Admin Panel:**
- `Ctrl/Cmd + S`: Save current form/settings
- `Ctrl/Cmd + E`: Enter edit mode
- `Esc`: Exit dialogs/modals

---

**Document Version:** 2.0  
**Last Updated:** 2025-11-13  
**Maintained By:** System Administrators  
**Change Log:** See `docs/CHANGELOG.md`
