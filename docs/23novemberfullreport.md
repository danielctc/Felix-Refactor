# System Architecture Documentation - November 23, 2025

## Executive Summary

This document provides a comprehensive overview of the notification and email composition systems implemented in the application, including browser notifications, real-time updates, and AI-powered email generation capabilities.

---

## Table of Contents

1. [System Architecture Overview](#system-architecture-overview)
2. [Browser Notification System](#browser-notification-system)
3. [Email Composition System](#email-composition-system)
4. [Real-time Update System](#real-time-update-system)
5. [Integration Points](#integration-points)
6. [Data Flow Diagrams](#data-flow-diagrams)
7. [Component Hierarchy](#component-hierarchy)
8. [Edge Functions](#edge-functions)
9. [Security & Authentication](#security--authentication)
10. [Future Enhancements](#future-enhancements)

---

## System Architecture Overview

```mermaid
graph TB
    subgraph "Client Layer"
        A[React Application]
        B[NotificationProvider]
        C[useBrowserNotifications Hook]
        D[EmailComposer Component]
    end
    
    subgraph "State Management"
        E[React Query]
        F[Supabase Client]
        G[Auth State]
    end
    
    subgraph "Backend Layer"
        H[Supabase Database]
        I[compose-email Function]
        J[send-report-notification Function]
        K[send-approval-email Function]
        L[email-summary Function]
    end
    
    subgraph "External Services"
        M[Lovable AI Gateway]
        N[Resend Email Service]
        O[Browser Notification API]
    end
    
    A --> B
    B --> C
    A --> D
    D --> I
    C --> O
    
    A --> E
    E --> F
    F --> H
    F --> G
    
    I --> M
    J --> N
    K --> N
    L --> N
    
    H -.realtime.-> F
    F -.events.-> C
```

### Key Components

- **Frontend**: React 18 with TypeScript
- **State Management**: TanStack React Query
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **AI Integration**: Lovable AI Gateway (Gemini 2.5 Flash)
- **Email Service**: Resend (with React Email templates)
- **Notifications**: Browser Notification API

---

## Browser Notification System

### Architecture

```mermaid
graph LR
    A[User Action] --> B{Event Type}
    B -->|Report Complete| C[useReportNotifications]
    B -->|Monitor Update| D[useMonitorNotifications]
    B -->|Data Builder| E[useDataBuilderNotifications]
    
    C --> F[useBrowserNotifications]
    D --> F
    E --> F
    
    F --> G{Permission?}
    G -->|Granted| H[Show Notification]
    G -->|Denied| I[Console Log]
    G -->|Default| J[Request Permission]
    
    J --> K{User Response}
    K -->|Allow| H
    K -->|Block| I
    
    H --> L[User Clicks]
    L --> M[Navigate to Resource]
```

### Implementation Details

#### Core Hook: `useBrowserNotifications.tsx`

```typescript
// Provides universal notification capabilities
export const useBrowserNotifications = () => {
  const showNotification = ({ title, body, icon, onClick }) => {
    // Permission handling
    // Notification creation
    // Click handler setup
    // Auto-close after 10s
  }
}
```

#### Feature-Specific Hooks

**1. Report Notifications**
- Triggers when `processingStatus` changes from "processing" to "completed"
- Shows progress modal during generation
- Browser notification on completion
- Auto-navigation on click

**2. Monitor Notifications**
- Listens to `monitor_updates` table via Supabase Realtime
- Triggers on new INSERT events
- Notifies user of new topic monitoring updates
- Links to `/premium/monitors`

**3. Data Builder Notifications**
- Monitors `prospect_lists` table status changes
- Tracks `lead_enrichment_jobs` completion
- Notifies on completion or failure
- Provides result counts

### Notification Flow

```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant H as Hook
    participant S as Supabase
    participant B as Browser API
    
    U->>C: Performs action
    C->>S: Database operation
    S-->>H: Realtime event
    H->>H: Check previous state
    H->>B: Request permission
    B-->>U: Permission prompt
    U->>B: Grants permission
    H->>B: Create notification
    B-->>U: Shows notification
    U->>B: Clicks notification
    B->>C: Trigger onClick
    C->>C: Navigate to resource
```

---

## Email Composition System

### Architecture

```mermaid
graph TB
    subgraph "Frontend"
        A[EmailComposer Component]
        B[Edit Tab]
        C[Preview Tab]
    end
    
    subgraph "AI Modes"
        D[Generate Mode]
        E[Improve Mode]
        F[HTMLify Mode]
    end
    
    subgraph "Backend"
        G[compose-email Edge Function]
        H[Lovable AI Gateway]
    end
    
    subgraph "Output"
        I[Plain Text Email]
        J[Structured JSON]
        K[HTML Email]
    end
    
    A --> B
    A --> C
    B --> D
    B --> E
    B --> F
    
    D --> G
    E --> G
    F --> G
    
    G --> H
    H --> G
    
    G --> J
    G --> K
    
    J --> I
    J --> K
    
    C -.renders.-> I
    C -.renders.-> K
```

### Email Composition Modes

#### 1. Generate Mode
```mermaid
flowchart LR
    A[User Prompt] --> B[System Prompt]
    B --> C[Context Data]
    C --> D{AI Processing}
    D --> E[Tool Call]
    E --> F[format_email]
    F --> G[JSON Output]
    G --> H[Subject]
    G --> I[Body]
```

**Input:**
- User prompt describing desired email
- Optional context (report title, user name, URL)

**Output:**
- Structured JSON with `subject` and `body`

#### 2. Improve Mode
```mermaid
flowchart LR
    A[Existing Email] --> B[User Suggestions]
    B --> C[AI Analysis]
    C --> D[Enhanced Version]
    D --> E[Improved Subject]
    D --> F[Improved Body]
```

**Input:**
- Existing email content
- Optional improvement suggestions

**Output:**
- Enhanced subject line
- Improved body content

#### 3. HTMLify Mode
```mermaid
flowchart LR
    A[Plain Text Email] --> B[AI Conversion]
    B --> C[HTML Generation]
    C --> D[Inline CSS]
    C --> E[Responsive Design]
    C --> F[Email-Safe HTML]
```

**Input:**
- Plain text email content

**Output:**
- Beautiful HTML with inline CSS
- Responsive, email-client compatible

### EmailComposer Component Structure

```mermaid
graph TB
    A[EmailComposer] --> B[Tabs]
    B --> C[Edit Tab]
    B --> D[Preview Tab]
    
    C --> E[AI Prompt Input]
    C --> F[Subject Field]
    C --> G[Body Textarea]
    C --> H[HTML Textarea]
    C --> I[Action Buttons]
    
    I --> J[Generate with AI]
    I --> K[Improve with AI]
    I --> L[Convert to HTML]
    
    D --> M[Subject Preview]
    D --> N[Body Preview]
    D --> O[HTML Render]
```

### Edge Function: `compose-email`

```mermaid
sequenceDiagram
    participant C as Client
    participant E as Edge Function
    participant A as AI Gateway
    
    C->>E: POST /compose-email
    Note over C,E: { mode, prompt, existingContent, context }
    
    E->>E: Validate request
    E->>E: Build system prompt
    E->>E: Build user prompt
    
    alt mode is generate or improve
        E->>A: Chat completion with tool
        A-->>E: Tool call response
        E->>E: Parse JSON from tool args
        E->>C: { subject, body }
    else mode is htmlify
        E->>A: Chat completion (no tool)
        A-->>E: HTML content
        E->>C: { html }
    end
    
    alt AI error
        E->>C: Error response
    end
```

---

## Real-time Update System

### Supabase Realtime Architecture

```mermaid
graph TB
    subgraph "Database Tables"
        A[monitor_updates]
        B[prospect_lists]
        C[lead_enrichment_jobs]
        D[report]
    end
    
    subgraph "Realtime Channels"
        E[monitor-updates Channel]
        F[prospect-updates Channel]
        G[enrichment-updates Channel]
    end
    
    subgraph "React Hooks"
        H[useMonitorNotifications]
        I[useDataBuilderNotifications]
        J[useReportNotifications]
    end
    
    subgraph "Notification Handler"
        K[useBrowserNotifications]
    end
    
    A -.INSERT.-> E
    B -.UPDATE.-> F
    C -.UPDATE.-> G
    
    E --> H
    F --> I
    G --> I
    D --> J
    
    H --> K
    I --> K
    J --> K
    
    K --> L[Browser Notification]
```

### Real-time Event Flow

```mermaid
sequenceDiagram
    participant DB as Database
    participant RT as Realtime
    participant H as Hook
    participant N as Notification
    participant U as User
    
    DB->>RT: INSERT/UPDATE event
    RT->>H: Broadcast to subscribers
    H->>H: Filter by user_id
    H->>H: Check status change
    
    alt Relevant event
        H->>N: Call showNotification
        N->>N: Check permission
        N->>U: Display notification
        U->>N: Clicks notification
        N->>H: Trigger onClick
        H->>H: Navigate to resource
    else Irrelevant event
        H->>H: Ignore
    end
```

---

## Integration Points

### Frontend Integration

```mermaid
graph TB
    A[App.tsx] --> B[NotificationProvider]
    B --> C[useMonitorNotifications]
    B --> D[useDataBuilderNotifications]
    
    E[Report Components] --> F[useReportNotifications]
    F --> G[useBrowserNotifications]
    
    C --> G
    D --> G
    
    H[Email Test Page] --> I[EmailComposer]
    I --> J[compose-email API]
```

### Backend Integration

```mermaid
graph LR
    A[Database Events] --> B[Realtime Channels]
    B --> C[Frontend Hooks]
    
    D[User Actions] --> E[Edge Functions]
    E --> F[AI Gateway]
    E --> G[Email Service]
    
    F -.response.-> E
    G -.confirmation.-> E
    E -.result.-> D
```

---

## Data Flow Diagrams

### Report Generation & Notification Flow

```mermaid
sequenceDiagram
    participant U as User
    participant W as Wizard
    participant DB as Database
    participant BF as Build Function
    participant UI as UI Component
    participant N as Notification
    
    U->>W: Submit report request
    W->>DB: Create report (status: processing)
    DB-->>UI: Status update
    UI->>UI: Show progress modal
    
    BF->>BF: Generate report
    BF->>DB: Update status (completed)
    
    DB-->>UI: Realtime update
    UI->>UI: Close modal
    UI->>N: Trigger notification
    N->>U: Show "Report Ready"
    
    U->>N: Click notification
    N->>UI: Navigate to report
```

### Email Composition Flow

```mermaid
sequenceDiagram
    participant U as User
    participant EC as EmailComposer
    participant EF as compose-email Function
    participant AI as Lovable AI
    
    U->>EC: Enter prompt
    U->>EC: Click "Generate"
    EC->>EF: POST { mode: 'generate', prompt }
    
    EF->>AI: Chat completion request
    AI->>AI: Process with tool
    AI-->>EF: Tool call with JSON
    EF->>EF: Parse arguments
    EF-->>EC: { subject, body }
    
    EC->>EC: Update fields
    EC->>U: Show generated content
    
    U->>EC: Click "Convert to HTML"
    EC->>EF: POST { mode: 'htmlify', existingContent }
    EF->>AI: Chat completion
    AI-->>EF: HTML string
    EF-->>EC: { html }
    EC->>U: Show HTML preview
```

### Monitor Alert Flow

```mermaid
sequenceDiagram
    participant C as Cron Job
    participant DB as Database
    participant RT as Realtime
    participant H as Hook
    participant N as Notification
    participant U as User
    
    C->>DB: Check for new updates
    C->>DB: INSERT monitor_updates
    
    DB->>RT: Broadcast INSERT
    RT->>H: Event received
    H->>H: Check user match
    H->>N: showNotification
    N->>U: Display alert
    
    U->>N: Click notification
    N->>U: Navigate to /premium/monitors
```

---

## Component Hierarchy

### Notification System Components

```mermaid
graph TB
    A[App Root] --> B[NotificationProvider]
    B --> C[useMonitorNotifications]
    B --> D[useDataBuilderNotifications]
    
    E[Report Pages] --> F[useReportNotifications]
    
    C --> G[useBrowserNotifications]
    D --> G
    F --> G
    
    G --> H[Browser API]
    
    F --> I[ProgressModal]
    I --> J[ReportProgressTracker]
```

### Email Composition Components

```mermaid
graph TB
    A[Test Page Route] --> B[EmailTestPage]
    B --> C[EmailComposer]
    
    C --> D[Tabs Component]
    D --> E[Edit Tab]
    D --> F[Preview Tab]
    
    E --> G[Input Field]
    E --> H[Textarea Fields]
    E --> I[Action Buttons]
    
    I --> J[Generate Button]
    I --> K[Improve Button]
    I --> L[HTMLify Button]
    
    F --> M[Subject Preview]
    F --> N[Body/HTML Preview]
    
    J --> O[compose-email API]
    K --> O
    L --> O
```

---

## Edge Functions

### Function Overview

```mermaid
graph TB
    subgraph "Email Functions"
        A[compose-email]
        B[send-report-notification]
        C[send-approval-email]
        D[email-summary]
    end
    
    subgraph "AI Integration"
        E[Lovable AI Gateway]
    end
    
    subgraph "Email Service"
        F[Resend API]
    end
    
    A --> E
    B --> F
    C --> F
    D --> F
    
    B -.uses React Email.-> G[Email Templates]
    C -.currently disabled.-> H[Placeholder]
    D -.full featured.-> I[HTML Builder]
```

### compose-email Function Details

**Endpoint:** `POST /compose-email`

**Request Body:**
```typescript
{
  mode: 'generate' | 'improve' | 'htmlify',
  prompt?: string,
  existingContent?: string,
  context?: {
    reportTitle?: string,
    userName?: string,
    reportUrl?: string
  }
}
```

**Response:**
```typescript
// For generate/improve modes
{
  subject: string,
  body: string
}

// For htmlify mode
{
  html: string
}
```

**Error Responses:**
- `429`: Rate limit exceeded
- `402`: Payment required (credits exhausted)
- `500`: Server error

**AI Configuration:**
- Model: `google/gemini-2.5-flash`
- Uses tool calling for structured output
- Streaming: No (single response)

---

## Security & Authentication

### Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    participant S as Supabase Auth
    participant EF as Edge Function
    
    U->>A: Login
    A->>S: Authenticate
    S-->>A: JWT token + session
    A->>A: Store in localStorage
    
    U->>A: Invoke function
    A->>EF: Request with JWT
    EF->>S: Verify JWT
    
    alt Valid token
        S-->>EF: User verified
        EF->>EF: Process request
        EF-->>A: Response
    else Invalid token
        S-->>EF: Unauthorized
        EF-->>A: 401 error
    end
```

### Edge Function Security

**Environment Variables:**
- `LOVABLE_API_KEY`: Auto-provisioned, secured
- `RESEND_API_KEY`: User-provided, encrypted
- `SUPABASE_URL`: Auto-configured
- `SUPABASE_ANON_KEY`: Auto-configured

**CORS Configuration:**
```typescript
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
```

**JWT Verification:**
- Configurable per function in `config.toml`
- `compose-email`: Requires authentication
- Public functions: Set `verify_jwt = false`

---

## Future Enhancements

### Planned Features

```mermaid
mindmap
  root((Future Enhancements))
    Notifications
      Push notifications via service worker
      Notification preferences UI
      Digest mode (batch notifications)
      Custom notification sounds
    Email System
      React Email template library
      Email preview service integration
      A/B testing for emails
      Email scheduling
      Template marketplace
    AI Integration
      Multi-model support
      Prompt versioning
      Cost tracking per request
      Fallback models
    Real-time
      Collaborative editing
      Live cursors
      Presence indicators
      Chat system
```

### Notification Enhancements

1. **Service Worker Integration**
   - Persist notifications across sessions
   - Background sync for offline scenarios
   - Rich notification actions

2. **User Preferences**
   - Per-feature notification settings
   - Quiet hours configuration
   - Notification frequency control

3. **Notification History**
   - View past notifications
   - Mark as read/unread
   - Archive and search

### Email System Enhancements

1. **Template Library**
   - Pre-built React Email templates
   - Customizable branding
   - Template versioning

2. **Advanced Features**
   - Email scheduling
   - Send time optimization
   - Bounce handling
   - Open/click tracking

3. **Testing Tools**
   - Email preview across clients
   - Spam score checking
   - Link validation

---

## Monitoring & Observability

### Key Metrics to Track

```mermaid
graph TB
    subgraph "Notification Metrics"
        A[Permission Grant Rate]
        B[Click-Through Rate]
        C[Notification Delivery Time]
        D[User Engagement]
    end
    
    subgraph "Email Metrics"
        E[Generation Success Rate]
        F[AI Response Time]
        G[User Satisfaction]
        H[Template Usage]
    end
    
    subgraph "System Health"
        I[Edge Function Latency]
        J[Database Connection Pool]
        K[Realtime Connection Status]
        L[API Rate Limits]
    end
    
    A --> M[Analytics Dashboard]
    B --> M
    C --> M
    D --> M
    E --> M
    F --> M
    G --> M
    H --> M
    I --> N[Monitoring Dashboard]
    J --> N
    K --> N
    L --> N
```

### Error Tracking

**Client-side:**
- Browser notification failures
- Permission denial handling
- Network request failures

**Server-side:**
- AI gateway errors (429, 402, 500)
- Database connection issues
- Email delivery failures

---

## Appendix

### Technology Stack

**Frontend:**
- React 18.3.1
- TypeScript 5.x
- TanStack React Query 5.83.0
- Radix UI Components
- Tailwind CSS

**Backend:**
- Supabase (PostgreSQL 15+)
- Deno Runtime (Edge Functions)
- Supabase Realtime

**External Services:**
- Lovable AI Gateway
  - Google Gemini 2.5 Flash
  - OpenAI GPT-5 series
- Resend Email Service
- Browser Notification API

### File Structure

```
src/
├── components/
│   ├── email/
│   │   ├── EmailComposer.tsx          # Main email composition UI
│   │   └── EmailTestPage.tsx          # Test harness
│   ├── NotificationProvider.tsx       # Global notification wrapper
│   └── ui/                            # Shadcn components
├── hooks/
│   ├── useBrowserNotifications.tsx    # Core notification hook
│   ├── useReportNotifications.tsx     # Report-specific
│   ├── useMonitorNotifications.tsx    # Monitor alerts
│   └── useDataBuilderNotifications.tsx # Data builder alerts
└── integrations/
    └── supabase/
        └── client.ts                  # Supabase client config

supabase/
├── functions/
│   ├── compose-email/
│   │   └── index.ts                   # AI email composition
│   ├── send-report-notification/
│   │   └── index.ts                   # Report completion emails
│   ├── send-approval-email/
│   │   └── index.ts                   # User approval emails
│   └── email-summary/
│       └── index.ts                   # Email summaries
└── config.toml                        # Edge function config
```

### API Reference

#### useBrowserNotifications

```typescript
const { showNotification } = useBrowserNotifications();

showNotification({
  title: string,              // Notification title
  body: string,               // Notification body text
  icon?: string,              // Optional icon URL
  onClick?: () => void        // Click handler
});
```

#### EmailComposer Props

```typescript
interface EmailComposerProps {
  initialSubject?: string;
  initialBody?: string;
  context?: {
    reportTitle?: string;
    userName?: string;
    reportUrl?: string;
  };
  onSend?: (subject: string, body: string, html: string) => void;
}
```

---

## Conclusion

This system provides a comprehensive notification and email composition infrastructure that:

1. **Keeps users informed** through multi-channel browser notifications
2. **Streamlines email creation** with AI-powered composition tools
3. **Ensures real-time updates** via Supabase Realtime subscriptions
4. **Maintains security** through proper authentication and authorization
5. **Scales efficiently** using edge functions and serverless architecture

The modular architecture allows for easy extension and maintenance, with clear separation of concerns between UI components, business logic hooks, and backend services.

---

**Document Version:** 1.0  
**Last Updated:** November 23, 2025  
**Author:** System Documentation  
**Status:** Active Development
