# Edge Functions API Documentation

**Version:** 1.0  
**Last Updated:** 2025-11-13  
**Base URL:** `https://awltjnhkkqamuvhommxk.supabase.co/functions/v1`

---

## Table of Contents

1. [Authentication](#authentication)
2. [Common Patterns](#common-patterns)
3. [Error Codes](#error-codes)
4. [Report Generation](#report-generation)
   - [/build](#build---generate-report)
   - [/c1](#c1---advanced-ai-generation)
5. [User Management](#user-management)
   - [/admin-users](#admin-users---user-administration)
6. [Analytics](#analytics)
   - [/track](#track---event-tracking)
7. [Content Management](#content-management)
   - [/enrich-context](#enrich-context---research-enrichment)
   - [/execute-tool](#execute-tool---tool-execution)
8. [Partner Services](#partner-services)
   - [/partner-health](#partner-health---scoring)
9. [Wizard Management](#wizard-management)
   - [/generate-wizard](#generate-wizard---wizard-generation)
   - [/generate-template](#generate-template---template-generation)
10. [Utilities](#utilities)
    - [/export-pdf](#export-pdf---pdf-export)
    - [/email-summary](#email-summary---email-notifications)
11. [Image Generation](#image-generation)
    - [/generate-report-type-images](#generate-report-type-images)
12. [Testing](#testing)
    - [/run-sample-report](#run-sample-report)
    - [/test-tool](#test-tool)

---

## Authentication

All edge functions (unless noted otherwise) require JWT authentication via the `Authorization` header.

### Request Headers

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

### Obtaining JWT Token

Use Supabase Auth to obtain a valid JWT token:

```typescript
import { supabase } from "@/integrations/supabase/client";

// Get current session token
const { data: { session } } = await supabase.auth.getSession();
const token = session?.access_token;

// Use in API calls
const response = await supabase.functions.invoke('function-name', {
  body: { /* your data */ },
});
```

### Token Validation

- Tokens are validated by extracting user info from `auth.users` table
- Expired or invalid tokens return `401 Unauthorized`
- Role-based functions check `user_roles` table for required permissions

---

## Common Patterns

### CORS Headers

All functions support CORS with the following headers:

```javascript
{
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS'
}
```

### OPTIONS Requests

All functions respond to preflight `OPTIONS` requests:

**Request:**
```http
OPTIONS /functions/v1/{function-name}
```

**Response:**
```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: *
Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type
Access-Control-Allow-Methods: POST, GET, DELETE, OPTIONS
```

### Response Format

Success responses follow this pattern:

```json
{
  "success": true,
  "data": { /* response data */ }
}
```

Error responses:

```json
{
  "error": "Error message",
  "details": "Additional error context (optional)",
  "code": "ERROR_CODE"
}
```

---

## Error Codes

### HTTP Status Codes

| Code | Meaning | Common Causes |
|------|---------|---------------|
| 200 | OK | Successful request |
| 201 | Created | Resource created successfully |
| 400 | Bad Request | Invalid payload, missing required fields |
| 401 | Unauthorized | Missing or invalid JWT token |
| 402 | Payment Required | Insufficient credits |
| 403 | Forbidden | Insufficient permissions (not admin) |
| 404 | Not Found | Resource doesn't exist |
| 405 | Method Not Allowed | Wrong HTTP method used |
| 408 | Request Timeout | Operation exceeded time limit |
| 422 | Unprocessable Entity | Validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |
| 503 | Service Unavailable | External API down |

### Application Error Codes

| Code | Description | Solution |
|------|-------------|----------|
| `INSUFFICIENT_CREDITS` | User has no credits remaining | Add credits via admin panel |
| `INVALID_REPORT_TYPE` | Unknown report type specified | Use: technology, vendor, practice, comparison |
| `VALIDATION_ERROR` | Content validation failed | Review validation violations in response |
| `ROLE_CHECK_FAILED` | User lacks required role | Grant admin/superadmin role |
| `API_KEY_MISSING` | Required API key not configured | Set secret via Lovable Cloud |
| `TIMEOUT_ERROR` | Operation timed out | Reduce detail level or retry |
| `EXTERNAL_API_ERROR` | Third-party API failed | Check external service status |
| `RLS_POLICY_VIOLATION` | Database permission denied | Verify user roles and RLS policies |

---

## Report Generation

### `/build` - Generate Report

Generate comprehensive reports using AI with tool calling, research enrichment, and quality scoring.

**Authentication:** Required (authenticated users)  
**Method:** POST  
**Timeout:** 8 minutes (480 seconds)

#### Request Body

```typescript
interface BuildRequest {
  // Report metadata
  reportType: string;              // 'technology' | 'vendor' | 'practice' | 'comparison'
  subject: string;                 // Main topic (e.g., "Kubernetes")
  vendor?: string;                 // Vendor name for vendor reports
  
  // Form data from wizard
  formData: Record<string, any>;   // Dynamic wizard form values
  
  // Configuration
  detailLevel?: string;            // 'minimal' | 'standard' | 'comprehensive'
  controlFrameVersion?: string;    // Control frame template version
  experimentId?: string;           // A/B test experiment ID
  
  // Customization
  maxDetailLevel?: {
    chartCount?: 'minimum' | 'standard' | 'maximum';
    sectionDepth?: 'brief' | 'standard' | 'detailed';
    externalResearch?: boolean;
  };
  
  // Multi-tenancy
  tenantId?: string;               // Tenant scope (null = global)
  isConfidential?: boolean;        // Private report flag
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('build', {
  body: {
    reportType: 'technology',
    subject: 'Kubernetes',
    formData: {
      use_case: 'container-orchestration',
      scale: 'enterprise',
      timeline: '6-months',
      budget_range: '50k-100k'
    },
    detailLevel: 'comprehensive',
    maxDetailLevel: {
      chartCount: 'maximum',
      externalResearch: true
    }
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "reportSlug": "kubernetes-tech-report-20251113",
  "creditsUsed": 4,
  "generationTime": 127.3,
  "quality": {
    "overallScore": 87.5,
    "completeness": 92.0,
    "depth": 85.0,
    "visualization": 88.0,
    "freshness": 86.0
  },
  "stats": {
    "wordCount": 5847,
    "chartCount": 24,
    "sectionCount": 8,
    "toolCallsCount": 12,
    "externalSourcesCount": 15
  }
}
```

#### Response (Insufficient Credits)

**Status:** 402 Payment Required

```json
{
  "error": "Insufficient credits",
  "code": "INSUFFICIENT_CREDITS",
  "required": 4,
  "available": 1,
  "details": "You need 4 credits but only have 1 available. Please contact an administrator to add credits."
}
```

#### Response (Validation Error)

**Status:** 422 Unprocessable Entity

```json
{
  "error": "Content validation failed",
  "code": "VALIDATION_ERROR",
  "violations": [
    {
      "rule": "minimum_word_count",
      "severity": "error",
      "message": "Report content is too short (1200 words, minimum 2000 required)",
      "location": "overall"
    },
    {
      "rule": "chart_density",
      "severity": "warning",
      "message": "Chart count (5) is below recommended density (8+)",
      "location": "visualizations"
    }
  ]
}
```

#### Response (Timeout)

**Status:** 408 Request Timeout

```json
{
  "error": "Report generation timed out after 480 seconds",
  "code": "TIMEOUT_ERROR",
  "details": "Consider using 'minimal' detail level or reducing external research requirements"
}
```

#### Progress Tracking

The function updates the `report_progress` table in real-time:

```typescript
// Subscribe to progress updates
const { data: progress } = await supabase
  .from('report_progress')
  .select('*')
  .eq('slug', reportSlug)
  .single();

console.log(progress);
// {
//   slug: 'kubernetes-tech-report-20251113',
//   stage: 'generating_content',
//   progress: 65,
//   current_section: 'Security and Compliance',
//   sections_complete: 5,
//   sections_total: 8,
//   charts_generated: 15,
//   charts_target: 24,
//   tool_calls_completed: 8,
//   tool_calls_total: 12,
//   estimated_time_remaining: 45
// }
```

#### Cost Calculation

```typescript
// Base cost from report_costs table
const baseCost = 4; // comprehensive technology report

// Additional cost for external research (RUBE)
const rubeInsights = 15;
const rubePerInsightCost = 0.15;
const rubeCost = rubeInsights * rubePerInsightCost; // 2.25

// Total credits
const totalCredits = baseCost + rubeCost; // 6.25 → rounded to 7
```

---

### `/c1` - Advanced AI Generation

Direct access to Thesys C1 model for advanced UI and content generation with tool calling.

**Authentication:** Required  
**Method:** POST  
**Timeout:** 5 minutes

#### Request Body

```typescript
interface C1Request {
  prompt: string;                  // User prompt
  systemPrompt?: string;           // Override default system prompt
  controlFrame?: object;           // Control frame configuration
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('c1', {
  body: {
    prompt: 'Generate a dashboard showing user analytics with charts',
    systemPrompt: 'You are a UI expert that creates beautiful dashboards',
    controlFrame: {
      components: ['charts', 'tables', 'metrics'],
      style: 'modern',
      colorScheme: 'professional'
    }
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "content": "<!-- Generated UI code -->",
  "toolCalls": [
    {
      "name": "generate_chart",
      "input": { "type": "bar", "data": [...] },
      "output": { "chartId": "chart-1" }
    }
  ],
  "tokensUsed": 1247
}
```

#### Response (Model Error)

**Status:** 503 Service Unavailable

```json
{
  "error": "Thesys API error: Model not available",
  "code": "EXTERNAL_API_ERROR",
  "statusCode": 503,
  "details": "The requested model 'c1/openai/gpt-5/v-20250930' is temporarily unavailable. Please try again later."
}
```

#### Environment Variables

Required secrets:
- `THESYS_API_KEY`: Thesys platform API key

Optional configuration:
- `C1_ENABLE_CONTROL_FRAME`: Enable control frame (default: false)

---

## User Management

### `/admin-users` - User Administration

Manage users, roles, credits, and profiles. Admin/superadmin access required.

**Authentication:** Required (admin or superadmin role)  
**Methods:** GET, POST, DELETE

#### GET - List Users

Retrieve all users with profiles, roles, and token balances.

**Request:**
```http
GET /functions/v1/admin-users
Authorization: Bearer <JWT_TOKEN>
```

**Response (Success):**

**Status:** 200 OK

```json
{
  "users": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "created_at": "2024-01-15T10:30:00Z",
      "profile": {
        "company_name": "Acme Corp",
        "job_title": "CTO",
        "status": "active"
      },
      "roles": ["admin"],
      "tokens": {
        "tokens_remaining": 25,
        "tokens_total": 50
      }
    }
  ],
  "total": 1
}
```

#### POST - Update User

Modify user profile, roles, or credits.

**Request Body:**

```typescript
interface UpdateUserRequest {
  userId: string;
  action: 'update_profile' | 'add_role' | 'remove_role' | 'add_credits' | 'set_credits' | 'update_status';
  
  // For update_profile
  profile?: {
    company_name?: string;
    job_title?: string;
  };
  
  // For add_role / remove_role
  role?: 'admin' | 'superadmin' | 'user';
  
  // For add_credits / set_credits
  credits?: number;
  
  // For update_status
  status?: 'active' | 'pending' | 'suspended';
}
```

**Example: Add Credits**

```typescript
const { data, error } = await supabase.functions.invoke('admin-users', {
  method: 'POST',
  body: {
    userId: 'user-uuid',
    action: 'add_credits',
    credits: 10
  }
});
```

**Response:**

```json
{
  "success": true,
  "user": {
    "id": "user-uuid",
    "tokens_remaining": 35,
    "tokens_total": 60
  }
}
```

**Example: Assign Admin Role**

```typescript
const { data, error } = await supabase.functions.invoke('admin-users', {
  method: 'POST',
  body: {
    userId: 'user-uuid',
    action: 'add_role',
    role: 'admin'
  }
});
```

**Response:**

```json
{
  "success": true,
  "roles": ["user", "admin"]
}
```

#### DELETE - Remove User

Permanently delete user account and all associated data.

**Request Body:**

```typescript
interface DeleteUserRequest {
  userId: string;
}
```

**Example:**

```typescript
const { data, error } = await supabase.functions.invoke('admin-users', {
  method: 'DELETE',
  body: {
    userId: 'user-uuid'
  }
});
```

**Response (Success):**

**Status:** 200 OK

```json
{
  "success": true
}
```

**Response (Self-Deletion Attempt):**

**Status:** 400 Bad Request

```json
{
  "error": "Cannot delete your own account"
}
```

#### Authorization Checks

```typescript
// Function verifies admin access
const { data: roles } = await supabase
  .from('user_roles')
  .select('role')
  .eq('user_id', currentUser.id)
  .in('role', ['admin', 'superadmin']);

if (!roles || roles.length === 0) {
  return { status: 403, error: 'Forbidden: Admin access required' };
}
```

---

## Analytics

### `/track` - Event Tracking

Track user activity, page views, report interactions, and partner engagement.

**Authentication:** Required  
**Method:** POST

#### Request Body

```typescript
interface TrackEventRequest {
  event: string;                   // Event name (max 120 chars)
  tenant_id?: string;              // Multi-tenancy scope
  session_id?: string;             // Browser session ID
  route?: string;                  // Current page route
  report_slug?: string;            // Related report
  partner_id?: string;             // Related partner
  vendor?: string;                 // Technology vendor
  tech_tags?: string[];            // Technology keywords
  meta?: Record<string, any>;      // Additional metadata
}
```

#### Example: Track Page View

```typescript
const { data, error } = await supabase.functions.invoke('track', {
  body: {
    event: 'page_view',
    route: '/reports',
    session_id: sessionStorage.getItem('session_id'),
    meta: {
      referrer: document.referrer,
      viewport: `${window.innerWidth}x${window.innerHeight}`
    }
  }
});
```

#### Example: Track Report Creation

```typescript
await supabase.functions.invoke('track', {
  body: {
    event: 'report_created',
    report_slug: 'kubernetes-tech-report-20251113',
    vendor: 'CNCF',
    tech_tags: ['kubernetes', 'docker', 'containers'],
    meta: {
      report_type: 'technology',
      detail_level: 'comprehensive',
      credits_used: 4
    }
  }
});
```

#### Example: Track Partner View

```typescript
await supabase.functions.invoke('track', {
  body: {
    event: 'partner_viewed',
    partner_id: 'partner-uuid',
    tech_tags: ['consulting', 'kubernetes'],
    meta: {
      source: 'search_results',
      position: 3
    }
  }
});
```

#### Common Events

| Event Name | Description | Required Fields |
|------------|-------------|-----------------|
| `page_view` | User visits a page | `route` |
| `report_created` | New report generated | `report_slug`, `vendor` |
| `report_viewed` | User views report | `report_slug` |
| `wizard_started` | User begins wizard | `route` |
| `wizard_completed` | Wizard submission | `report_slug` |
| `partner_viewed` | Partner profile viewed | `partner_id` |
| `partner_clicked` | Partner website clicked | `partner_id` |
| `ad_impression` | Ad displayed | `meta.ad_id` |
| `ad_click` | Ad clicked | `meta.ad_id` |
| `search_performed` | Search query | `meta.query` |
| `export_pdf` | Report PDF export | `report_slug` |

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "eventId": "event-uuid"
}
```

#### Response (Invalid Event)

**Status:** 400 Bad Request

```json
{
  "error": "Invalid event field",
  "details": "Event name must be between 1 and 120 characters"
}
```

#### Analytics Queries

Retrieve tracked events:

```sql
-- User activity over last 7 days
SELECT 
  event,
  COUNT(*) as count,
  DATE(created_at) as date
FROM analytics_event
WHERE user_id = 'user-uuid'
  AND created_at >= NOW() - INTERVAL '7 days'
GROUP BY event, DATE(created_at)
ORDER BY date DESC;

-- Popular reports
SELECT 
  report_slug,
  COUNT(*) as views
FROM analytics_event
WHERE event = 'report_viewed'
  AND created_at >= NOW() - INTERVAL '30 days'
GROUP BY report_slug
ORDER BY views DESC
LIMIT 10;

-- Partner engagement
SELECT 
  partner_id,
  COUNT(CASE WHEN event = 'partner_viewed' THEN 1 END) as views,
  COUNT(CASE WHEN event = 'partner_clicked' THEN 1 END) as clicks
FROM analytics_event
WHERE partner_id IS NOT NULL
GROUP BY partner_id;
```

---

## Content Management

### `/enrich-context` - Research Enrichment

Fetch external research data (RUBE - Research Using Best Evidence) to enrich report context.

**Authentication:** Required  
**Method:** POST  
**Timeout:** 2 minutes

#### Request Body

```typescript
interface EnrichContextRequest {
  query: string;                   // Search query
  maxResults?: number;             // Max insights (default: 10)
  domains?: string[];              // Restrict to specific domains
  excludeDomains?: string[];       // Exclude domains
  dateRange?: {
    start: string;                 // ISO date
    end: string;                   // ISO date
  };
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('enrich-context', {
  body: {
    query: 'Kubernetes security best practices 2024',
    maxResults: 15,
    domains: ['kubernetes.io', 'cncf.io', 'aquasec.com'],
    dateRange: {
      start: '2024-01-01',
      end: '2024-12-31'
    }
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "insights": [
    {
      "id": "insight-1",
      "title": "Kubernetes Security Best Practices",
      "url": "https://kubernetes.io/docs/concepts/security/",
      "domain": "kubernetes.io",
      "excerpt": "Security is a key concern for Kubernetes deployments...",
      "publishedDate": "2024-06-15",
      "relevanceScore": 0.95,
      "metadata": {
        "author": "Kubernetes Authors",
        "type": "documentation"
      }
    }
  ],
  "totalFound": 15,
  "queryTime": 1.2
}
```

#### Response (Rate Limited)

**Status:** 429 Too Many Requests

```json
{
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT_EXCEEDED",
  "retryAfter": 60,
  "details": "You have exceeded the research API rate limit. Please try again in 60 seconds."
}
```

#### Environment Variables

Required:
- `TAVILY_API_KEY` or `PERPLEXITY_API_KEY`: Research API keys

---

### `/execute-tool` - Tool Execution

Execute individual AI tools for specific tasks (charts, calculations, analysis).

**Authentication:** Required  
**Method:** POST

#### Request Body

```typescript
interface ExecuteToolRequest {
  toolId: string;                  // Tool identifier from c1_tools table
  inputParams: Record<string, any>; // Tool-specific input
  reportSlug?: string;             // Associate with report
}
```

#### Example: Generate Financial Projection

```typescript
const { data, error } = await supabase.functions.invoke('execute-tool', {
  body: {
    toolId: 'financial-calculator-uuid',
    inputParams: {
      initial_investment: 100000,
      annual_growth_rate: 0.15,
      years: 5,
      monthly_costs: 5000
    },
    reportSlug: 'kubernetes-tech-report-20251113'
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "executionId": "execution-uuid",
  "result": {
    "total_cost": 300000,
    "roi": 1.45,
    "payback_period_months": 22,
    "npv": 145000,
    "projections": [
      { "year": 1, "revenue": 115000, "costs": 60000, "profit": 55000 },
      { "year": 2, "revenue": 132250, "costs": 60000, "profit": 72250 },
      { "year": 3, "revenue": 152087, "costs": 60000, "profit": 92087 },
      { "year": 4, "revenue": 174900, "costs": 60000, "profit": 114900 },
      { "year": 5, "revenue": 201135, "costs": 60000, "profit": 141135 }
    ]
  },
  "duration_ms": 234
}
```

#### Response (Tool Not Found)

**Status:** 404 Not Found

```json
{
  "error": "Tool not found",
  "toolId": "invalid-tool-uuid"
}
```

#### Available Tools

Query `c1_tools` table for available tools:

```typescript
const { data: tools } = await supabase
  .from('c1_tools')
  .select('*')
  .eq('is_active', true)
  .eq('c1_enabled', true);
```

---

## Partner Services

### `/partner-health` - Scoring

Calculate engagement scores and health metrics for technology partners.

**Authentication:** Required (admin)  
**Method:** POST

#### Request Body

```typescript
interface PartnerHealthRequest {
  partnerId?: string;              // Single partner (optional)
  recalculateAll?: boolean;        // Recalculate all partners (default: false)
}
```

#### Example: Score Single Partner

```typescript
const { data, error } = await supabase.functions.invoke('partner-health', {
  body: {
    partnerId: 'partner-uuid'
  }
});
```

#### Example: Recalculate All

```typescript
const { data, error } = await supabase.functions.invoke('partner-health', {
  body: {
    recalculateAll: true
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "partnerId": "partner-uuid",
  "healthScore": 87.5,
  "breakdown": {
    "engagement": 85,
    "tagRelevance": 90,
    "evidenceQuality": 88,
    "freshnessScore": 87,
    "tierBoost": 5
  },
  "recommendations": [
    "Increase content freshness by updating profile quarterly",
    "Add more technology tags for better discoverability"
  ],
  "lastCalculated": "2024-11-13T10:30:00Z"
}
```

#### Scoring Algorithm

```typescript
// Weighted scoring
const score = 
  (tagMatchWeight * tagRelevance) +
  (engagementWeight * engagementScore) +
  (evidenceWeight * evidenceQuality) +
  (freshnessWeight * freshnessScore) +
  (tierBoostWeight * tierBonus);

// Default weights (configurable via partner_weights table)
const defaultWeights = {
  tagMatchWeight: 1.0,
  engagementWeight: 1.0,
  evidenceWeight: 1.0,
  freshnessWeight: 1.0,
  tierBoostWeight: 1.0
};
```

---

## Wizard Management

### `/generate-wizard` - Wizard Generation

AI-powered generation of custom wizard configurations based on user requirements.

**Authentication:** Required  
**Method:** POST

#### Request Body

```typescript
interface GenerateWizardRequest {
  name: string;                    // Wizard name
  description: string;             // Purpose description
  reportType: string;              // Target report type
  practiceArea?: string;           // Domain filter
  technology?: string;             // Technology focus
  requirements?: string[];         // User requirements
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('generate-wizard', {
  body: {
    name: 'Cloud Migration Assessment',
    description: 'Evaluate cloud migration feasibility and costs',
    reportType: 'practice',
    practiceArea: 'cloud',
    technology: 'AWS',
    requirements: [
      'Assess current infrastructure',
      'Calculate migration costs',
      'Identify risks and dependencies',
      'Generate migration timeline'
    ]
  }
});
```

#### Response (Success)

**Status:** 201 Created

```json
{
  "wizardId": "wizard-uuid",
  "slug": "cloud-migration-assessment",
  "formSchema": {
    "sections": [
      {
        "title": "Current Infrastructure",
        "fields": [
          {
            "id": "servers_count",
            "type": "number",
            "label": "Number of Servers",
            "required": true,
            "min": 1
          },
          {
            "id": "databases",
            "type": "select",
            "label": "Database Systems",
            "options": ["PostgreSQL", "MySQL", "Oracle", "SQL Server"],
            "multiple": true
          }
        ]
      },
      {
        "title": "Migration Goals",
        "fields": [
          {
            "id": "timeline",
            "type": "select",
            "label": "Desired Timeline",
            "options": ["3 months", "6 months", "12 months"],
            "required": true
          }
        ]
      }
    ]
  },
  "systemPrompt": "Generate a comprehensive cloud migration assessment report..."
}
```

---

### `/generate-template` - Template Generation

Generate report templates for quick-start workflows.

**Authentication:** Required (admin)  
**Method:** POST

#### Request Body

```typescript
interface GenerateTemplateRequest {
  name: string;
  reportType: string;
  baseTemplate?: string;           // Existing template to modify
  customizations?: {
    sections?: string[];
    chartTypes?: string[];
    detailLevel?: string;
  };
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('generate-template', {
  body: {
    name: 'Quick Tech Assessment',
    reportType: 'technology',
    customizations: {
      sections: ['Overview', 'Capabilities', 'Pricing', 'Alternatives'],
      chartTypes: ['bar', 'line', 'comparison'],
      detailLevel: 'minimal'
    }
  }
});
```

#### Response (Success)

**Status:** 201 Created

```json
{
  "templateId": "template-uuid",
  "name": "Quick Tech Assessment",
  "configuration": {
    "sections": ["Overview", "Capabilities", "Pricing", "Alternatives"],
    "chartTypes": ["bar", "line", "comparison"],
    "detailLevel": "minimal"
  },
  "estimatedGenerationTime": 45,
  "estimatedCredits": 2
}
```

---

## Utilities

### `/export-pdf` - PDF Export

Export reports to PDF format with custom styling.

**Authentication:** Required  
**Method:** POST  
**Timeout:** 2 minutes

#### Request Body

```typescript
interface ExportPDFRequest {
  reportSlug: string;
  options?: {
    includeCharts?: boolean;       // Include chart images (default: true)
    includeTableOfContents?: boolean; // Add TOC (default: true)
    pageSize?: 'letter' | 'a4';    // Paper size (default: 'letter')
    orientation?: 'portrait' | 'landscape'; // Default: 'portrait'
    headerText?: string;           // Custom header
    footerText?: string;           // Custom footer
  };
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('export-pdf', {
  body: {
    reportSlug: 'kubernetes-tech-report-20251113',
    options: {
      includeCharts: true,
      includeTableOfContents: true,
      pageSize: 'a4',
      headerText: 'Confidential Report',
      footerText: 'Generated by Canvas Lens'
    }
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "pdfUrl": "https://awltjnhkkqamuvhommxk.supabase.co/storage/v1/object/public/reports/kubernetes-tech-report-20251113.pdf",
  "fileSize": 2457600,
  "pageCount": 42
}
```

#### Response (Report Not Found)

**Status:** 404 Not Found

```json
{
  "error": "Report not found",
  "reportSlug": "invalid-slug"
}
```

---

### `/email-summary` - Email Notifications

Send email notifications with report summaries and links.

**Authentication:** Required  
**Method:** POST

#### Request Body

```typescript
interface EmailSummaryRequest {
  reportSlug: string;
  recipients: string[];            // Email addresses
  subject?: string;                // Custom subject line
  includeAttachment?: boolean;     // Attach PDF (default: false)
  message?: string;                // Additional message
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('email-summary', {
  body: {
    reportSlug: 'kubernetes-tech-report-20251113',
    recipients: ['team@example.com', 'cto@example.com'],
    subject: 'Kubernetes Assessment Report Ready',
    includeAttachment: false,
    message: 'The requested Kubernetes assessment is now available.'
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "emailsSent": 2,
  "messageIds": [
    "msg-uuid-1",
    "msg-uuid-2"
  ]
}
```

#### Environment Variables

Required:
- `RESEND_API_KEY`: Email delivery service API key

---

## Image Generation

### `/generate-report-type-images`

Generate hero images for report types using AI image generation.

**Authentication:** Required (admin)  
**Method:** POST

#### Request Body

```typescript
interface GenerateImageRequest {
  reportType: string;              // Report type name
  regenerate?: boolean;            // Force regeneration (default: false)
  prompt?: string;                 // Custom prompt (optional)
  style?: 'professional' | 'modern' | 'technical'; // Visual style
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('generate-report-type-images', {
  body: {
    reportType: 'technology',
    style: 'modern',
    prompt: 'Abstract technology concept with circuit boards and data visualization'
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "imageUrl": "https://awltjnhkkqamuvhommxk.supabase.co/storage/v1/object/public/report-types/technology-hero.jpg",
  "thumbnailUrl": "https://awltjnhkkqamuvhommxk.supabase.co/storage/v1/object/public/report-types/technology-thumb.jpg",
  "width": 1200,
  "height": 800
}
```

#### Environment Variables

Required:
- `FREEPIK_API_KEY`: Image generation API key

---

## Testing

### `/run-sample-report`

Generate a sample report for testing and validation.

**Authentication:** Required (admin)  
**Method:** POST

#### Request Body

```typescript
interface SampleReportRequest {
  reportType: string;
  detailLevel?: string;
  validateOnly?: boolean;          // Only validate, don't save (default: false)
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('run-sample-report', {
  body: {
    reportType: 'technology',
    detailLevel: 'standard',
    validateOnly: true
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "reportSlug": "sample-tech-report-20251113",
  "validationResults": {
    "passed": true,
    "violations": [],
    "warnings": [
      {
        "rule": "chart_diversity",
        "message": "Consider using more varied chart types"
      }
    ]
  },
  "qualityScore": 85.5
}
```

---

### `/test-tool`

Test individual AI tool execution without creating reports.

**Authentication:** Required (admin)  
**Method:** POST

#### Request Body

```typescript
interface TestToolRequest {
  toolId: string;
  testInput: Record<string, any>;
  validateOutput?: boolean;
}
```

#### Example Request

```typescript
const { data, error } = await supabase.functions.invoke('test-tool', {
  body: {
    toolId: 'financial-calculator-uuid',
    testInput: {
      initial_investment: 50000,
      annual_growth_rate: 0.1,
      years: 3
    },
    validateOutput: true
  }
});
```

#### Response (Success)

**Status:** 200 OK

```json
{
  "success": true,
  "output": {
    "total_cost": 150000,
    "roi": 1.2
  },
  "executionTime": 145,
  "validationPassed": true
}
```

---

## Rate Limits

### Default Limits

| Endpoint | Rate Limit | Window |
|----------|-----------|--------|
| `/build` | 10 requests | per hour |
| `/c1` | 30 requests | per hour |
| `/track` | 1000 requests | per hour |
| `/admin-users` | 100 requests | per hour |
| `/enrich-context` | 50 requests | per hour |
| `/execute-tool` | 100 requests | per hour |
| `/export-pdf` | 20 requests | per hour |

### Rate Limit Headers

Responses include rate limit information:

```http
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 7
X-RateLimit-Reset: 1699876543
```

### Rate Limit Exceeded

**Status:** 429 Too Many Requests

```json
{
  "error": "Rate limit exceeded",
  "limit": 10,
  "remaining": 0,
  "resetAt": "2024-11-13T11:30:00Z",
  "retryAfter": 1800
}
```

---

## Webhooks

### Report Generation Webhook

Configure webhooks to receive notifications when reports complete:

```typescript
// Register webhook URL in app_settings
const { data } = await supabase
  .from('app_settings')
  .update({ webhook_url: 'https://yourapp.com/webhooks/report' });

// Webhook payload
{
  "event": "report.completed",
  "reportSlug": "kubernetes-tech-report-20251113",
  "userId": "user-uuid",
  "creditsUsed": 4,
  "qualityScore": 87.5,
  "timestamp": "2024-11-13T10:45:00Z"
}
```

---

## SDK Examples

### JavaScript/TypeScript

```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://awltjnhkkqamuvhommxk.supabase.co',
  'your-anon-key'
);

// Generate report
const { data: report, error } = await supabase.functions.invoke('build', {
  body: {
    reportType: 'technology',
    subject: 'Kubernetes',
    formData: { /* wizard data */ },
    detailLevel: 'comprehensive'
  }
});

if (error) {
  console.error('Report generation failed:', error);
} else {
  console.log('Report created:', report.reportSlug);
}
```

### cURL

```bash
# Generate report
curl -X POST https://awltjnhkkqamuvhommxk.supabase.co/functions/v1/build \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "reportType": "technology",
    "subject": "Kubernetes",
    "formData": {},
    "detailLevel": "comprehensive"
  }'

# Track event
curl -X POST https://awltjnhkkqamuvhommxk.supabase.co/functions/v1/track \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "event": "page_view",
    "route": "/reports"
  }'
```

### Python

```python
import httpx
import asyncio

async def generate_report():
    async with httpx.AsyncClient() as client:
        response = await client.post(
            'https://awltjnhkkqamuvhommxk.supabase.co/functions/v1/build',
            headers={
                'Authorization': f'Bearer {jwt_token}',
                'Content-Type': 'application/json'
            },
            json={
                'reportType': 'technology',
                'subject': 'Kubernetes',
                'formData': {},
                'detailLevel': 'comprehensive'
            }
        )
        return response.json()

report = asyncio.run(generate_report())
print(f"Report created: {report['reportSlug']}")
```

---

## Monitoring & Debugging

### Edge Function Logs

View logs via Lovable Cloud:

1. Navigate to Cloud → Functions
2. Select function name
3. View recent logs with filters

**Log Levels:**
- `INFO`: Normal operations
- `WARN`: Non-critical issues
- `ERROR`: Failed operations
- `DEBUG`: Detailed execution traces

### Database Logging

Track function errors in `edge_function_errors` table:

```sql
SELECT 
  function_name,
  error_message,
  error_stack,
  created_at,
  metadata
FROM edge_function_errors
WHERE created_at >= NOW() - INTERVAL '1 day'
ORDER BY created_at DESC;
```

### Performance Monitoring

Query execution times and success rates:

```sql
-- Average execution time by function
SELECT 
  function_name,
  AVG(duration_ms) as avg_duration,
  COUNT(*) as total_calls,
  COUNT(CASE WHEN success THEN 1 END) as successful,
  COUNT(CASE WHEN NOT success THEN 1 END) as failed
FROM c1_tool_executions
WHERE executed_at >= NOW() - INTERVAL '7 days'
GROUP BY function_name;
```

---

## Changelog

### Version 1.0 (2024-11-13)

**Initial Release:**
- `/build` - Report generation with AI
- `/c1` - Thesys C1 integration
- `/track` - Analytics tracking
- `/admin-users` - User management
- `/enrich-context` - Research enrichment
- `/execute-tool` - Tool execution
- `/partner-health` - Partner scoring
- `/generate-wizard` - Wizard generation
- `/export-pdf` - PDF export
- `/email-summary` - Email notifications

---

## Support

**Documentation:** [docs.lovable.dev](https://docs.lovable.dev)  
**API Status:** [status.lovable.dev](https://status.lovable.dev)  
**Report Issues:** GitHub Issues  
**Email Support:** support@lovable.dev

---

**API Version:** 1.0  
**Last Updated:** 2025-11-13  
**Generated By:** Canvas Lens Documentation System
