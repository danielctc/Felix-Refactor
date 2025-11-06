# Report Data Collection & Display Configuration Guide

## Overview
This guide documents where report data collection items, banned terms, and UI components are configured across the system.

## 1. Data Collection Requirements

### Location: `src/data/control-frame-templates.ts`

Each detail level template now includes `data_requirements`:

**Brief Reports:**
```typescript
data_requirements: {
  required_blocks: ["demo_availability", "pricing_breakdown", "key_metrics"],
  optional_blocks: ["social_sentiment", "community_activity"],
  collection_priority: "Speed over depth"
}
```

**Balanced Reports:**
```typescript
data_requirements: {
  required_blocks: [
    "demo_availability",
    "pricing_breakdown", 
    "social_sentiment",
    "key_metrics",
    "analyst_opinions"
  ],
  optional_blocks: ["community_activity", "customer_testimonials", "integration_ecosystem"]
}
```

**Comprehensive Reports:**
```typescript
data_requirements: {
  required_blocks: [
    "demo_availability",
    "pricing_breakdown",
    "social_sentiment",
    "analyst_opinions",
    "key_metrics",
    "security_compliance",
    "community_activity",
    "integration_ecosystem"
  ],
  optional_blocks: ["customer_testimonials", "case_studies", "technical_specifications"]
}
```

## 2. Banned Terms Configuration

### Location: `supabase/functions/build/banned-terms.ts`

The banned terms filter prevents specific analyst firm names from appearing in reports:

```typescript
export const BANNED_TERMS: Record<string, string> = {
  "Gartner": "leading industry analyst reports",
  "Forrester": "market research firms",
  "IDC": "technology research firms",
  "451 Research": "analyst insights"
}
```

### Integration Point: `supabase/functions/build/index.ts`

Banned terms are applied before sending prompts to Thesys:

```typescript
const sanitizedSubject = replaceBannedTerms(subject);
const sanitizedSystemPrompt = replaceBannedTerms(systemPrompt);
const sanitizedExtendedUserMessage = replaceBannedTerms(extendedUserMessage);
```

## 3. Report Display Components

### Core Components

#### ThesysRenderer
**Location:** `src/components/report-studio/ThesysRenderer.tsx`

Renders all Thesys component types including:
- Layout: Card, Header, MiniCardBlock, SectionBlock
- Charts: BarChartV2, LineChartV2, PieChartV2, RadarChartV2 (500px height, p-8 padding)
- Data: **SupportingEvidenceCard**, **SocialSentimentCard** ✨ NEW
- Content: TextContent, TagBlock, List, Table

#### SupportingEvidenceCard ✨ NEW
**Location:** `src/components/report-studio/SupportingEvidenceCard.tsx`

Displays demo availability and other supporting evidence:
- Summary text
- Source name with link
- Last verified date (UK format)
- Official source badge

**Usage in reports:**
```json
{
  "component": "SupportingEvidence",
  "props": {
    "evidence": [
      {
        "summary": "Evidence description",
        "source": "Source name",
        "permalink": "https://...",
        "verified_date": "2025-01-15",
        "is_official": true
      }
    ]
  }
}
```

#### SocialSentimentCard ✨ NEW
**Location:** `src/components/report-studio/SocialSentimentCard.tsx`

Displays Reddit and community sentiment:
- Positive/Negative tabs
- Comment text
- Upvote counts
- Subreddit and permalink
- Sentiment indicators

**Usage in reports:**
```json
{
  "component": "SocialSentiment",
  "props": {
    "data": {
      "positive": [
        {
          "text": "Great product, very easy to use!",
          "upvotes": 45,
          "subreddit": "saas",
          "permalink": "https://reddit.com/...",
          "sentiment": "positive"
        }
      ],
      "negative": [
        {
          "text": "Pricing is too high for small teams",
          "upvotes": 23,
          "subreddit": "startups",
          "permalink": "https://reddit.com/...",
          "sentiment": "negative"
        }
      ]
    }
  }
}
```

#### SmartGrid
**Location:** `src/components/report-studio/SmartGrid.tsx`

Responsive grid layout for cards and components:
- Columns: 1, 2, 3, or 4
- Variants: default (gap-6), compact (gap-4), spacious (gap-8)
- Automatically responsive

## 4. Icon System

### Fixed Icon Mapping
**Location:** `src/components/report-studio/ThesysRenderer.tsx`

Icon names now properly convert kebab-case to PascalCase with fallback map:

```typescript
const ICON_FALLBACK_MAP = {
  'pound-sterling': 'PoundSterling',
  'trending-up': 'TrendingUp',
  'check-circle': 'CheckCircle',
  // ... 20+ more mappings
}
```

**Contextual Icons** for MiniCards:
- Pricing/Cost → `PoundSterling` (chart-1 color)
- Integration → `Puzzle` (chart-2 color)
- User Experience → `Smile` (chart-3 color)
- Features → `CheckCircle` (chart-4 color)
- Performance → `Zap` (chart-5 color)
- Support → `Headphones` (chart-6 color)

## 5. Data Collection Sources (Future Implementation)

### Insight Enrichment Connectors
**Location:** `supabase/functions/build/index.ts`

To be enhanced with:
- **Social Sentiment**: Reddit comments, upvotes, sentiment classification
- **Analyst Opinions**: Anonymized industry insights (no firm names)
- **Community Activity**: GitHub stars/forks, Stack Overflow questions
- **User Reviews**: G2, Capterra, TrustRadius ratings
- **Documentation Quality**: API docs, SDK availability

### Search Queries (Planned)
```typescript
const searches = [
  `reddit ${subject} review`,
  `reddit ${subject} pros cons`,
  `${subject} user experience reddit`,
  `${subject} github`,
  `${subject} stack overflow`
];
```

## 6. Chart Spacing & Formatting

All charts now use consistent spacing:
- **Height**: 500px (increased from 400px)
- **Padding**: p-8 (increased from p-6)
- **Margins**: mb-8 between charts
- **Colors**: Use report-isolated CSS variables (--chart-1 through --chart-10)

## 7. Currency & Localization

**Location:** `src/lib/i18n/formatting.ts`

All currency automatically converts to UK format:
- Format: £ (GBP)
- Locale: en-GB
- Functions: `formatCurrency()`, `convertToUKCurrency()`

## Next Steps

### Immediate
1. ✅ Icon mapping fixed
2. ✅ Chart spacing improved
3. ✅ Supporting evidence component
4. ✅ Social sentiment component
5. ✅ Banned terms filter
6. ✅ Data requirements configuration

### Short-term
1. Expand the enrichment service to collect Reddit sentiment
2. Add GitHub/Stack Overflow stats collection
3. Implement analyst opinion extraction with term replacement
4. Create CommunityActivityCard component
5. Update master prompts in database with guardrails

### Long-term
1. Add ComparisonGrid component for vendor comparisons
2. Implement SmartChart auto-selection logic
3. Add report structure validation in build function
4. Create report preview/testing interface

## Testing

To test the new components, generate a report and check:
- ✅ No question mark icons (contextual icons showing)
- ✅ Charts have 500px height with proper spacing
- ✅ Supporting evidence formatted cleanly (not raw JSON)
- ✅ No banned terms appear (Gartner → "industry analyst reports")
- ⏳ Social sentiment displays when available (needs enrichment service enhancement)
- ⏳ All currency in £ (GBP)
