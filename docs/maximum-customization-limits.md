# Maximum Customization & System Limits

## 🚀 How Far Can You Push It?

This document outlines the absolute limits of the report customization system and what happens when you max out every setting.

## System Limits

### Context Window
- **Model**: Claude 4 (Sonnet/Opus)
- **Total capacity**: 200,000 tokens
- **Input budget**: ~44,000 tokens remaining after system/control frame
- **Output budget**: Up to 16,384 tokens (configurable per generation)

### Report Generation Limits

| Setting | Minimum | Standard | Maximum | Notes |
|---------|---------|----------|---------|-------|
| **Word Count** | 1,000 | 3,000-6,000 | 10,000+ | Maximum setting uses 12,000 token budget |
| **Chart Count** | 2-3 | 4-6 | 20+ | Limited by token budget and section count |
| **Context Items** | 5 | 20-30 | 50 | Hard limit in build function |
| **Sections** | 3 | 6-8 | 40+ | All 40+ sections can be selected |
| **Metrics** | 10 | 30-50 | 100+ | Following standardized metric schema |
| **Generation Time** | 30-60s | 90-120s | 3-5 min | Maximum detail with exhaustive research |
| **Credit Cost** | 1 | 1-2 | 2-3 | Exhaustive mode uses extra credits |

## Maximum Configuration

### Detail Level: MAXIMUM

```typescript
{
  detailLevel: 'comprehensive',
  maxDetailLevel: {
    wordCount: 'maximum',        // 10,000+ words
    contextDepth: 'exhaustive',  // Maximum enrichment insights + web searches
    chartCount: 'maximum'         // 15-20+ charts
  }
}
```

**What this generates:**
- 10,000+ words of content
- 20+ charts and visualizations
- 100+ standardized metrics
- 50 context items (maximum)
- 40+ sections (if all selected)
- 3-5 minute generation time
- 2-3 credits consumed

### Layout Customization

```typescript
{
  layout: {
    density: 'spacious',      // Maximum padding/spacing
    columnCount: 'two-column', // Magazine-style layout
    cardStyle: 'glass',        // Glassmorphism with blur
    maxWidth: 'full'           // 100% viewport width
  }
}
```

### Typography Customization

```typescript
{
  typography: {
    headingFont: 'Playfair Display', // Serif for elegance
    bodyFont: 'Inter',                // Sans for readability
    monoFont: 'JetBrains Mono',       // Modern code font
    scale: 'large',                   // 125% base size
    headingWeight: 'bold'             // Maximum emphasis
  }
}
```

**Supported Google Fonts (Auto-loaded):**
- Inter, Sora, Playfair Display, Merriweather
- Roboto, Open Sans, Lato, Montserrat
- Poppins, Source Sans Pro, Work Sans, DM Sans
- Fira Code, JetBrains Mono, IBM Plex Mono

### Chart Styling

```typescript
{
  chartStyle: {
    colorPalette: 'vibrant',   // Maximum color saturation
    chartType: 'v2',           // Modern chart components
    showGrid: true,
    showLegend: true,
    customColors: [            // Optional: Override palette
      '221 83% 53%',  // HSL strings
      '142 76% 36%',
      '24 100% 50%'
    ]
  },
  components: {
    maxChartsPerSection: 10    // Maximum charts in single section
  }
}
```

**Color Palettes Available:**
1. **Default**: Blue, green, orange (professional)
2. **Professional**: Navy, teal, burgundy (corporate)
3. **Vibrant**: Pink, purple, indigo (creative)
4. **Pastel**: Soft blues, purples, pinks (gentle)
5. **Monochrome**: Grays with blue accent (minimal)
6. **Custom**: User-defined HSL colors

### Component Visibility

```typescript
{
  components: {
    showMiniCards: true,       // KPI summary cards
    showAccordions: true,      // Collapsible sections
    showTables: true,          // Data comparison tables
    showQuotes: true,          // Testimonials/quotes
    showBadges: true,          // Tags and labels
    maxChartsPerSection: 10    // Up to 10 charts per section
  }
}
```

### Section Selection: ALL 40+ Sections

You can select **all sections simultaneously**:

**Core** (5):
- identity, scope_adoption, pricing_costs, architecture_delivery, system_requirements

**Performance** (4):
- performance, reliability_recovery, scalability, storage

**Security** (3):
- security, compliance_data_protection, privacy_governance

**Integration** (3):
- integration_apis, observability, automation_tooling

**Operations** (3):
- upgrades_lifecycle, support, training_content

**Vendor** (3):
- vendor_health, sustainability, accessibility_i18n

**Legal** (3):
- legal_contracts, migration, exit

**Analysis** (4):
- risks_dependencies, alternatives_complements, sentiment_adoption_signals, charts_images

**Legacy** (8):
- demo_availability, key_metrics, social_sentiment, analyst_opinions, community_activity, customer_testimonials, case_studies, security_compliance

**Total**: 40 sections possible

## Token Budget Breakdown (Maximum Configuration)

### Input (~44,000 tokens)

```
System Prompt:               2,000 tokens
Control Frame Template:      1,500 tokens
Chart Requirements:          1,000 tokens
Token Budget Instructions:     500 tokens
Variable Substitutions:        200 tokens
Context Items (50 max):     35,000 tokens (700 tokens avg each)
Partners Data:               2,000 tokens
Security Summary:              300 tokens
Metadata:                      500 tokens
```

### Output (~12,000 tokens for maximum)

```
Headers & Metadata:            500 tokens
MiniCards (20):              1,000 tokens (50 each)
Charts (20):                 4,000 tokens (200 each avg)
Tables (10):                 2,000 tokens (200 each)
Text Content:                3,500 tokens (~2,600 words)
Accordions & Lists:          1,000 tokens
```

## What Happens When You Max Everything Out?

### Generation Process

1. **Validation** (2-3s)
   - Schema validation
   - Credit check
   - Context preparation

2. **Insight Enrichment** (30-60s) - Only in exhaustive mode
   - Fetches 20+ additional context items
   - Runs sentiment analysis
   - Gathers GitHub stats, Reddit comments
   - Pulls analyst insights

3. **AI Generation** (120-180s)
   - Claude 4 processes 44K token input
   - Generates 12K token output
   - Follows strict chart requirements
   - Validates metric schema compliance

4. **Post-Processing** (5-10s)
   - Empty section filtering
   - Chart data validation
   - Markdown rendering
   - Theme application

**Total Time**: 3-5 minutes

### Resource Usage

- **Credits**: 2-3 (vs 1 standard)
- **API Calls**: 
  - 1 Thesys API call
  - 0-1 enrichment API call (exhaustive only)
  - 2-3 database queries
- **Output Size**: ~50KB JSON (vs ~15KB standard)
- **Render Time**: 500-1000ms (vs 200-300ms standard)

## Performance Optimization Tips

### For Speed

1. **Use Standard Detail Level**
   - wordCount: 'standard' (3K words)
   - contextDepth: 'normal' (no extra research)
   - chartCount: 'standard' (4-6 charts)
   - Generation time: 30-60 seconds

2. **Select Fewer Sections**
   - Choose 6-8 most relevant sections
   - Skip legacy sections if using new metrics
   - Focus on chart-heavy sections

3. **Balanced Layout**
   - density: 'comfortable'
   - columnCount: 'auto'
   - Standard fonts (Inter/Sora)

### For Maximum Detail

1. **Use Comprehensive + Maximum**
   - detailLevel: 'comprehensive'
   - All maxDetailLevel settings at maximum
   - Select 10-15 key sections (not all 40)

2. **Provide Rich Context**
   - Upload CSV data files
   - Include URLs to documentation
   - Add specific metrics in questions field

3. **Allow Extra Time**
   - Set user expectations (3-5 min)
   - Consider background generation
   - Implement progress indicators

## Limits & Edge Cases

### What WILL Work

✅ 40 sections selected with maximum detail
✅ 20+ charts in a single report
✅ Custom fonts from Google Fonts
✅ Full-width layout with glass cards
✅ 10,000+ word reports
✅ 100+ metrics following schema

### What WON'T Work

❌ More than 50 context items (hard limit)
❌ Output > 16,384 tokens (model limit)
❌ Custom fonts outside Google Fonts (needs manual setup)
❌ Real-time streaming generation (batch only)
❌ Editing reports after generation (regenerate required)
❌ Custom chart types beyond V1/V2

### Edge Cases

⚠️ **All 40 sections + maximum detail**
- Theoretical limit: possible but **not recommended**
- Token budget: Will hit output limit (~16K tokens)
- Generation time: 5+ minutes
- Risk: May truncate if exceeds limits
- **Recommendation**: Select 15-20 sections max for best results

⚠️ **Empty sections with maximum settings**
- System automatically filters empty sections
- Won't waste tokens on missing data
- May result in fewer sections than selected
- Shows friendly message if all sections empty

⚠️ **Custom color palette with 10+ colors**
- Only first 7 colors used per chart
- Additional colors ignored
- **Recommendation**: Provide 5-7 colors for consistency

## Testing Maximum Configuration

### Test Scenario 1: Speed Test (Baseline)

```typescript
{
  detailLevel: 'brief',
  includedSections: ['identity', 'pricing_costs', 'performance'],
  maxDetailLevel: {
    wordCount: 'standard',
    contextDepth: 'normal',
    chartCount: 'standard'
  }
}
```

**Expected**: 30-60 seconds, 1 credit, 2-3 charts

### Test Scenario 2: Balanced (Recommended)

```typescript
{
  detailLevel: 'balanced',
  includedSections: [
    'identity', 'pricing_costs', 'performance', 
    'security', 'sentiment_adoption_signals'
  ],
  layout: { density: 'comfortable', cardStyle: 'elevated' },
  typography: { headingFont: 'Sora', bodyFont: 'Inter', scale: 'medium' },
  chartStyle: { colorPalette: 'professional' }
}
```

**Expected**: 90-120 seconds, 1-2 credits, 4-6 charts

### Test Scenario 3: MAXIMUM

```typescript
{
  detailLevel: 'comprehensive',
  includedSections: [
    'identity', 'scope_adoption', 'pricing_costs', 'architecture_delivery',
    'performance', 'reliability_recovery', 'security', 'compliance_data_protection',
    'integration_apis', 'scalability', 'vendor_health', 'sentiment_adoption_signals'
  ], // 12 sections (recommended max)
  maxDetailLevel: {
    wordCount: 'maximum',
    contextDepth: 'exhaustive',
    chartCount: 'maximum'
  },
  layout: {
    density: 'spacious',
    columnCount: 'two-column',
    cardStyle: 'glass',
    maxWidth: 'wide'
  },
  typography: {
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    monoFont: 'JetBrains Mono',
    scale: 'large',
    headingWeight: 'bold'
  },
  chartStyle: {
    colorPalette: 'vibrant',
    showGrid: true,
    showLegend: true
  },
  components: {
    showMiniCards: true,
    showAccordions: true,
    showTables: true,
    showQuotes: true,
    showBadges: true,
    maxChartsPerSection: 10
  }
}
```

**Expected**: 3-5 minutes, 2-3 credits, 15-20 charts, 10,000+ words

## Summary

**You CAN push this extremely far:**
- ✅ Generate 10,000+ word reports with 20+ charts
- ✅ Select all 40 sections (though 12-15 recommended)
- ✅ Customize every visual aspect (fonts, layout, colors)
- ✅ Control chart count and component visibility
- ✅ Use exhaustive research mode for maximum context

**Practical Recommendations:**
1. **For production**: Use balanced settings (6-8 sections, balanced detail)
2. **For demos**: Use comprehensive with 10-12 sections
3. **For deep research**: Use maximum with 12-15 focused sections
4. **For prototypes**: Use brief with 3-5 sections

**The system is designed to handle maximum settings, but optimal results come from thoughtful selection of 10-15 relevant sections rather than enabling all 40.**
