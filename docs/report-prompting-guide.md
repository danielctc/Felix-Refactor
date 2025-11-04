# Complete Guide to Report Building with Thesys

This guide covers everything you need to know about building structured, visual reports using the Thesys API and Google Sheets integration.

---

## Table of Contents

1. [Google Sheets Integration](#google-sheets-integration)
2. [Understanding Context Windows](#understanding-context-windows)
3. [Report Structure & Layout](#report-structure--layout)
4. [Thesys Component Reference](#thesys-component-reference)
5. [System Prompt Engineering](#system-prompt-engineering)
6. [Partner Selection System](#partner-selection-system)
7. [Best Practices & Examples](#best-practices--examples)

---

## Google Sheets Integration

### Required Sheet Structure

Your Google Sheet must have the following columns in this exact order:

| Column | Required | Type | Description | Example |
|--------|----------|------|-------------|---------|
| `id` | Yes | Text | Unique identifier for the entry | `partner-001`, `evidence-123` |
| `title` | Yes | Text | Short descriptive title | "AWS Migration Case Study" |
| `source_url` | Yes | URL | Full URL to the source | `https://example.com/article` |
| `captured_at` | Yes | Date/DateTime | When the data was captured | `2025-01-15` or `2025-01-15 14:30:00` |
| `excerpt` | Yes | Text | Key excerpt or summary (max 5000 chars) | "Company X reduced costs by 40%..." |
| `tags` | Yes | Text | Comma-separated tags | `cloud, aws, migration, fintech` |

### Sheet Setup Steps

1. **Create a new Google Sheet** with the columns above
2. **Make the sheet publicly viewable** (or accessible via link):
   - File → Share → Change to "Anyone with the link can view"
3. **Get the Sheet ID** from the URL:
   ```
   https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit
   ```
4. **Paste the Sheet ID** into the Report Studio's "Sheet Override" field

### Data Validation Rules

- **IDs**: Must be unique across all rows
- **URLs**: Must be valid HTTP/HTTPS URLs
- **Tags**: 
  - Comma-separated (spaces are trimmed)
  - Minimum 1 tag, maximum 32 tags per entry
  - Each tag max 64 characters
- **Excerpt**: Between 1-5000 characters
- **Title**: Between 1-512 characters

### Example Sheet Data

```
id              | title                        | source_url                    | captured_at | excerpt                           | tags
----------------|------------------------------|-------------------------------|-------------|-----------------------------------|-------------------
case-001        | AWS Migration Success        | https://example.com/case1     | 2025-01-15  | Company reduced costs by 40%...  | aws,cloud,fintech
partner-abc     | CloudTech Solutions Overview | https://cloudtech.com/about   | 2025-01-10  | Leading cloud migration partner  | cloud,aws,azure
evidence-xyz    | Market Trends Q1 2025        | https://research.com/q1-2025  | 2025-01-05  | Cloud adoption increased 60%...  | cloud,trends
```

### Common Issues

❌ **Problem**: "Invalid source_url"
✅ **Solution**: Ensure URLs start with `http://` or `https://`

❌ **Problem**: "Missing required column"
✅ **Solution**: Check column names match exactly (case-sensitive)

❌ **Problem**: "Sheet not accessible"
✅ **Solution**: Make sure sharing permissions are set to "Anyone with the link"

---

## Understanding Context Windows

### Model Comparison

Different Thesys models have different context window limits:

| Model | Input Tokens | Output Tokens | Best For |
|-------|--------------|---------------|----------|
| **GPT-5** (Default) | 380K | 128K | Best balance of quality & context |
| **Claude Sonnet 4** | 180K | 64K | Fast generation, good for shorter reports |
| **GPT-4.1** (Experimental) | 1M | 32K | Massive context, complex reports |
| **Claude 3.5 Haiku** (Experimental) | 180K | 8K | Budget option, simple reports |

### Token Estimation

Rough token estimates for planning:
- **1 token** ≈ 4 characters
- **Context Bundle** ≈ 500-2000 tokens each
- **System Prompt** ≈ 2000-5000 tokens
- **Partner Data** ≈ 100-200 tokens per partner

### Best Practices

1. **For complex reports with 20+ context bundles**: Use GPT-4.1
2. **For standard reports (5-15 bundles)**: Use GPT-5 (default)
3. **For quick summaries**: Use Claude Sonnet 4 or Haiku
4. **Monitor output length**: If you need very long reports (>10K words), use GPT-5

---

## Report Structure & Layout

### Fundamental Layout Patterns

#### 1. Single Column (Linear)

```
Heading: "Report Title"
Paragraph: Introduction text
BarChart: Data visualization
Paragraph: Analysis
Divider
Heading: "Conclusion"
Paragraph: Summary
```

**Use when**: Simple, narrative-driven reports

#### 2. Two Column (Side-by-Side)

```
Grid with 2 columns:
  Left Column:
    - BarChart: Revenue trends
    - Paragraph: Analysis
  Right Column:
    - RadialChart: Progress
    - ListBlock: Key points
```

**Use when**: Comparing data or balancing text with visuals

#### 3. Three Column (Dashboard)

```
Grid with 3 columns:
  Column 1: RadialChart showing KPI
  Column 2: PieChart showing distribution
  Column 3: MiniChart showing trends
  
Divider

Full-width BarChart below
```

**Use when**: Creating dashboard-style overviews

#### 4. Mixed Layout

```
Heading: "Executive Summary"
Grid with 2 columns:
  Left: Paragraph (60% width)
  Right: RadialChart (40% width)

Divider

Full-width LineChart

Grid with 3 columns:
  Three PieCharts side-by-side
```

**Use when**: Complex reports with varied content types

---

## Thesys Component Reference

### Content Components

#### Text
```
Text: "Basic text content without formatting"
```
- Use for: Simple inline text
- Styling: None (plain text)

#### Heading
```
Heading: "Section Title"
```
- Use for: Section titles, major divisions
- Levels: Automatically sized based on hierarchy

#### Paragraph
```
Paragraph: "Longer text content with automatic line breaks and spacing."
```
- Use for: Body text, analysis, descriptions
- Styling: Automatically formatted with proper spacing

#### Markdown
```
Markdown: 
"# Title
- Bullet point
- Another point

**Bold text** and *italic text*"
```
- Use for: Rich formatted text
- Supports: Headers, lists, bold, italic, links, code blocks

---

### Chart Components

#### BarChart
```
BarChart showing quarterly revenue:
- Q1: $2.5M
- Q2: $3.1M
- Q3: $3.8M
- Q4: $4.2M

Orientation: vertical
Color scheme: primary
```

**Configuration options:**
- Orientation: `vertical` | `horizontal`
- Stacked: `true` | `false`
- Color scheme: `primary` | `secondary` | `accent`

**Use when:**
- Comparing categories
- Showing trends over time
- Displaying rankings

#### LineChart
```
LineChart showing user growth:
- Jan: 1,200
- Feb: 1,800
- Mar: 2,400
- Apr: 3,100
- May: 3,900

Show trend line: true
Multiple series: allowed
```

**Configuration options:**
- Multiple lines: Yes (for comparisons)
- Data points: Shown or hidden
- Smooth curves: Optional

**Use when:**
- Showing trends over time
- Comparing multiple series
- Demonstrating growth/decline

#### PieChart
```
PieChart showing market share:
- Company A: 35%
- Company B: 28%
- Company C: 22%
- Others: 15%

Style: donut
Show labels: true
```

**Configuration options:**
- Style: `pie` | `donut`
- Label position: `inside` | `outside`
- Colors: Auto-assigned from theme

**Use when:**
- Showing proportions/percentages
- Illustrating part-to-whole relationships
- Maximum 8 segments (readability)

#### AreaChart
```
AreaChart showing traffic sources:
Series 1 (Organic): [100, 150, 200, 280, 320]
Series 2 (Paid): [50, 80, 120, 150, 180]
Series 3 (Direct): [30, 35, 40, 45, 50]

Stacked: true
Fill opacity: 0.6
```

**Configuration options:**
- Stacked: `true` | `false`
- Opacity: 0.1 - 1.0
- Multiple series: Yes

**Use when:**
- Showing cumulative values
- Comparing multiple trends
- Emphasizing magnitude

#### RadarChart
```
RadarChart showing skill assessment:
- Technical: 85
- Communication: 92
- Leadership: 78
- Innovation: 88
- Execution: 90

Scale: 0-100
Grid levels: 5
```

**Configuration options:**
- Multiple series: Yes (for comparisons)
- Scale: Custom min/max
- Grid levels: 3-10

**Use when:**
- Multi-dimensional comparisons
- Skill/capability assessments
- Showing balance across metrics

#### RadialChart
```
RadialChart showing progress:
- Value: 75
- Target: 100
- Label: "Q1 Goal Progress"

Style: single
Color: success (green)
```

**Variants:**
1. **Single Series**: One progress ring
2. **Multi Series**: Multiple concentric rings
3. **Goal Progress**: With target line

**Use when:**
- Showing progress to goal
- Displaying percentage completion
- Compact KPI visualization

#### MiniChart (Sparkline)
```
MiniChart: [45, 52, 48, 63, 58, 71, 68, 75]

Type: line
Color: primary
Size: compact
```

**Configuration options:**
- Type: `line` | `bar` | `area`
- Size: `compact` | `small` | `medium`
- Interactive: Optional

**Use when:**
- Inline trends in tables
- Compact visualizations
- Quick pattern recognition

---

### Layout Components

#### Grid
```
Grid with 2 columns:
  Column 1 (60% width):
    Paragraph: "Main content..."
  Column 2 (40% width):
    RadialChart: Progress indicator

Grid gap: medium
Responsive: stacks on mobile
```

**Configuration options:**
- Columns: 2-4 (auto-responsive)
- Column widths: Equal or custom ratios
- Gap: `small` | `medium` | `large`

**Common patterns:**
- 2-column: 50/50, 60/40, 70/30
- 3-column: 33/33/33, 50/25/25
- 4-column: 25/25/25/25

#### Divider
```
Divider

Style: solid
Spacing: large
Color: border
```

**Configuration options:**
- Style: `solid` | `dashed` | `dotted`
- Spacing: `small` | `medium` | `large`
- Color: Inherits from theme

**Use when:**
- Separating major sections
- Creating visual breaks
- Improving readability

---

### Display Components

#### Image
```
Image:
- URL: "https://example.com/chart.png"
- Alt text: "Market analysis chart"
- Size: large
- Caption: "Q1 2025 Market Trends"
```

**Configuration options:**
- Size: `small` | `medium` | `large` | `full-width`
- Aspect ratio: Preserved or custom
- Caption: Optional

#### ListBlock
```
ListBlock (ordered):
1. First key point with detailed explanation
2. Second point with sub-items:
   - Sub-point A
   - Sub-point B
3. Third point

Style: numbered
Indentation: auto
```

**Configuration options:**
- Style: `bullet` | `numbered` | `checkbox`
- Nested levels: Up to 3
- Spacing: `compact` | `comfortable`

#### Steps
```
Steps:
1. Initial Setup
   Description: Configure your environment
   Status: Complete
   
2. Data Import
   Description: Load your context bundles
   Status: In Progress
   
3. Generate Report
   Description: Run the build process
   Status: Pending
```

**Configuration options:**
- Orientation: `vertical` | `horizontal`
- Show status: `yes` | `no`
- Clickable: Optional

#### CodeBlock
```
CodeBlock (language: typescript):
const generateReport = async () => {
  const result = await buildReport({
    slug: 'my-report',
    subject: 'Analysis'
  });
  return result;
};

Theme: dark
Line numbers: shown
Copy button: enabled
```

**Configuration options:**
- Language: Auto-detected or specified
- Theme: `light` | `dark`
- Features: Line numbers, copy button, highlighting

---

### Form & Input Components

#### Input
```
Input:
- Label: "Company Name"
- Placeholder: "Enter company name"
- Type: text
- Required: true
```

#### TextArea
```
TextArea:
- Label: "Additional Comments"
- Placeholder: "Share your thoughts..."
- Rows: 4
- Max length: 500
```

#### Select
```
Select:
- Label: "Report Type"
- Options: ["Executive", "Technical", "Financial"]
- Default: "Executive"
```

#### RadioGroup
```
RadioGroup:
- Label: "Preferred Format"
- Options:
  * PDF
  * Excel
  * Web
- Default: PDF
```

#### Checkbox
```
Checkbox:
- Label: "Include confidential data"
- Checked: false
```

#### Switch
```
Switch:
- Label: "Enable notifications"
- State: on
```

#### Slider
```
Slider:
- Label: "Confidence Level"
- Min: 0
- Max: 100
- Default: 75
- Step: 5
```

---

### Interactive Components

#### Button
```
Button:
- Text: "View Detailed Analysis"
- Variant: primary
- Action: Navigate to /details
- Icon: ArrowRight
```

**Variants:**
- `primary`: Main actions
- `secondary`: Alternative actions
- `outline`: Subtle actions
- `ghost`: Minimal actions

#### FollowupBlock
```
FollowupBlock:
- Title: "Explore Further"
- Options:
  * "Compare with previous quarter" → /compare
  * "View raw data" → /data
  * "Download report" → /download
  
Style: cards
Layout: grid
```

**Use when:**
- Providing next steps
- Creating interactive drill-downs
- Offering related actions

---

## System Prompt Engineering

### Basic Structure

```
You are an expert [DOMAIN] analyst creating a [REPORT_TYPE] report.

STRUCTURE:
1. [Section 1 name]
   - Component type and layout
2. [Section 2 name]
   - Component type and layout

REQUIREMENTS:
- Use specific Thesys components
- Follow brand guidelines
- Include data from context

STYLE:
- Tone: [professional/casual/technical]
- Audience: [executives/engineers/general]
- Length: [concise/detailed/comprehensive]
```

### Template Examples

#### Executive Summary Template

```
You are a business intelligence analyst creating an executive summary.

STRUCTURE:
1. Hero Heading with report title
2. Grid (2 columns, 60/40):
   - Left: Executive summary paragraph (150-200 words)
   - Right: RadialChart showing overall progress
3. Divider
4. Grid (3 columns):
   - Column 1: Key metric with RadialChart
   - Column 2: Key metric with RadialChart  
   - Column 3: Key metric with RadialChart
5. Heading: "Detailed Analysis"
6. BarChart showing quarterly performance
7. Paragraph: Analysis of trends (200-300 words)
8. Heading: "Recommendations"
9. Steps component with 3-5 action items
10. FollowupBlock with next actions

REQUIREMENTS:
- All metrics must have context from provided data
- Use {{PRIMARY_COLOR}} for charts
- Include specific numbers and percentages
- Keep executive summary non-technical

STYLE:
- Tone: Professional, confident
- Audience: C-suite executives
- Focus on: Business impact, ROI, strategic insights
```

#### Technical Analysis Template

```
You are a technical architect creating a detailed system analysis.

STRUCTURE:
1. Heading: "[SUBJECT] Technical Analysis"
2. Markdown: Table of contents with anchor links
3. Divider
4. Heading: "System Overview"
5. Paragraph: Architecture description (300-400 words)
6. Grid (2 columns):
   - Left: BarChart showing component performance
   - Right: RadarChart showing capability scores
7. Divider
8. Heading: "Detailed Metrics"
9. Grid (2 columns):
   - Left: LineChart showing trends over time
   - Right: ListBlock with key findings
10. CodeBlock: Example configuration
11. Heading: "Recommendations"
12. Steps with technical implementation steps

REQUIREMENTS:
- Include technical specifications
- Reference specific technologies from context
- Use code examples where appropriate
- Link to {{source_url}} from context bundles

STYLE:
- Tone: Technical, precise
- Audience: Software engineers, architects
- Include: Code snippets, configuration examples
```

#### Visual Dashboard Template

```
You are a data visualization expert creating an interactive dashboard.

STRUCTURE:
1. Heading: "{{REPORT_TITLE}} Dashboard"
2. Grid (4 columns):
   - Column 1: RadialChart (KPI 1)
   - Column 2: RadialChart (KPI 2)
   - Column 3: RadialChart (KPI 3)
   - Column 4: RadialChart (KPI 4)
3. Divider
4. Grid (2 columns):
   - Left: BarChart (full height)
   - Right: Grid (2 rows):
     * PieChart
     * PieChart
5. Divider
6. Full-width LineChart with multiple series
7. Grid (3 columns):
   - MiniChart 1
   - MiniChart 2
   - MiniChart 3
8. FollowupBlock: "Explore data by..."

REQUIREMENTS:
- All charts must use real data from context
- Consistent color scheme ({{PRIMARY_COLOR}})
- Interactive elements for drill-down
- Mobile-responsive layout

STYLE:
- Tone: Data-driven, objective
- Audience: Analysts, managers
- Focus on: Trends, comparisons, patterns
```

---

### Advanced Prompt Techniques

#### 1. Conditional Sections

```
IF {{CONTEXT_COUNT}} > 10:
  Include comprehensive analysis section with multiple charts
ELSE:
  Include summary section with single chart
  
IF comparison_targets length > 0:
  Add competitive analysis section with RadarChart
```

#### 2. Dynamic Component Selection

```
For each context bundle tagged with "performance":
  - Create a BarChart
  - Add analysis paragraph below

For each context bundle tagged with "case-study":
  - Create a Card with excerpt
  - Link to {{source_url}}
```

#### 3. Partner Integration

```
PARTNER SECTION:
If Relevant Partners exist in context:
  1. Heading: "Recommended Partners"
  2. Grid (3 columns):
     For each partner:
       - Card component:
         * Partner name (heading)
         * Description (paragraph)
         * Tags (badges)
         * Website link (button)
  
  Sort by: Tag relevance first, then weighted score
  Maximum: 9 partners (3x3 grid)
```

#### 4. Variable Substitution

Available template variables:

```
{{REPORT_TITLE}} - Auto-generated from slug
{{REPORT_SLUG}} - Unique identifier
{{REPORT_TYPE}} - Type from dropdown
{{SUBJECT}} - User-provided subject
{{COMPARISON_ITEMS}} - Comma-separated context titles
{{CONTEXT_COUNT}} - Number of context bundles
{{CURRENCY}} - £ (configurable)
{{LOCALE}} - en-GB (configurable)
{{PRIMARY_COLOR}} - From design tokens
{{SECONDARY_COLOR}} - From design tokens
{{BRAND_FONT}} - From design tokens
{{HEADING_FONT}} - From design tokens
{{CHART_REQUIREMENTS}} - Report-type specific rules
```

Usage example:
```
Use {{PRIMARY_COLOR}} for all primary charts
Format currency as {{CURRENCY}}1,234
Report type: {{REPORT_TYPE}}
```

---

## Partner Selection System

### How It Works

The system automatically selects relevant partners for your reports using a two-stage process:

#### Stage 1: Tag Matching (Priority)
1. Extracts all tags from your context bundles
2. Queries partners table for matching tags
3. Ranks partners by number of matching tags
4. Selects top matches (up to 10)

#### Stage 2: Weighted Fallback
If fewer than 5 partners found via tags:
1. Fetches additional partners (excluding already selected)
2. Calculates weighted scores using:
   - **Engagement Score**: `engagement_score * engagement_weight`
   - **Tier Boost**: Category (gold=3, silver=2, bronze=1) * `tier_boost_weight`
   - **Freshness**: Based on `last_active_at` * `freshness_weight`
3. Ranks by total weighted score
4. Fills to minimum 5 partners

### Partner Weights Configuration

Default weights (configurable in `partner_weights` table):

| Weight | Default | Description |
|--------|---------|-------------|
| `tag_match_weight` | 1.0 | Importance of tag matches |
| `engagement_weight` | 1.0 | Importance of engagement score |
| `tier_boost_weight` | 1.0 | Importance of partner tier |
| `freshness_weight` | 1.0 | Importance of recent activity |
| `evidence_weight` | 1.0 | Reserved for future use |

### Partner Data Format

Partners are injected into the context as:

```
Relevant Partners:
- Partner Name: Description text
  Website: https://partner-website.com
  Tags: cloud, aws, migration
```

### Using Partners in Reports

To display partners in your report, update your system prompt:

```
PARTNERS SECTION (if partners exist in context):
1. Heading: "Recommended Partners"
2. Text: "Based on the technologies and requirements discussed, here are relevant partners:"
3. Grid (3 columns):
   For each partner:
     - Heading: Partner name
     - Paragraph: Description
     - ListBlock: Tags
     - Button: "Visit Website" → partner.website_url
```

---

## Best Practices & Examples

### Best Practice #1: Progressive Disclosure

✅ **Good: Start broad, then drill down**
```
1. Executive summary (high-level)
2. Key metrics (visual)
3. Detailed analysis (in-depth)
4. Technical details (optional drill-down via FollowupBlock)
```

❌ **Bad: Everything at once**
```
1. Massive paragraph with all details
2. 20 charts with no context
3. Technical jargon without explanation
```

---

### Best Practice #2: Visual Hierarchy

✅ **Good: Clear structure**
```
# Main Heading (largest)
Overview paragraph

## Section Heading (medium)
BarChart
Analysis paragraph

## Section Heading (medium)
PieChart  
Analysis paragraph
```

❌ **Bad: Flat structure**
```
Text
Chart
Text
Chart
Text
Chart
(No hierarchy or grouping)
```

---

### Best Practice #3: Data-to-Ink Ratio

✅ **Good: One chart per key insight**
```
Heading: "Revenue Growth"
LineChart showing quarterly revenue
Paragraph: "Revenue increased 45% year-over-year..."
```

❌ **Bad: Chart overload**
```
BarChart (revenue by month)
LineChart (same data as line)
AreaChart (same data filled)
PieChart (monthly percentages)
(All showing essentially the same thing)
```

---

### Best Practice #4: Mobile Responsiveness

✅ **Good: Grid adapts**
```
Grid (3 columns on desktop, stacks on mobile):
  - Chart 1
  - Chart 2
  - Chart 3

Grids automatically stack vertically on small screens
```

✅ **Good: Reasonable chart complexity**
```
BarChart with 5-10 categories
(Readable on mobile)
```

❌ **Bad: Too complex for mobile**
```
BarChart with 50 categories
(Unreadable when scaled down)
```

---

### Best Practice #5: Context Integration

✅ **Good: Reference context explicitly**
```
"According to the AWS Migration Case Study (context bundle: case-001), 
companies achieved an average 40% cost reduction..."

[BarChart showing cost reduction data]
```

❌ **Bad: Generic statements**
```
"Companies often see cost reductions with cloud migration."
[Generic chart with no specific data]
```

---

### Complete Example: Market Analysis Report

```
You are a market research analyst creating a comprehensive market analysis report.

REPORT STRUCTURE:

1. HERO SECTION
   - Heading: "{{REPORT_TITLE}}"
   - Paragraph: Executive summary highlighting key findings (150 words)
   - Grid (3 columns):
     * RadialChart: Market share (current)
     * RadialChart: Growth rate (YoY)
     * RadialChart: Customer satisfaction

2. MARKET OVERVIEW
   - Heading: "Market Landscape"
   - Grid (2 columns, 60/40):
     * Left: BarChart showing market size by segment
     * Right: ListBlock with key market characteristics
   - Paragraph: Detailed market analysis (250 words)

3. COMPETITIVE ANALYSIS
   - Heading: "Competitive Positioning"
   - RadarChart: Multi-dimensional comparison (5-7 dimensions)
   - Grid (2 columns):
     * Left: Paragraph analyzing strengths
     * Right: Paragraph analyzing opportunities
   
4. TRENDS & INSIGHTS
   - Heading: "Key Trends"
   - LineChart: Multi-series showing trends over time
   - Grid (3 columns):
     * MiniChart 1: Trend indicator
     * MiniChart 2: Trend indicator
     * MiniChart 3: Trend indicator
   - Paragraph: Trend analysis and implications (200 words)

5. PARTNERS & SOLUTIONS
   - Heading: "Recommended Partners"
   - Text: "Based on the analysis, consider these partners:"
   - Grid (3 columns):
     FOR EACH partner in context:
       - Card:
         * Heading: Partner name
         * Paragraph: Partner description
         * ListBlock: Tags as bullet points
         * Button: "Visit Website"

6. RECOMMENDATIONS
   - Heading: "Strategic Recommendations"
   - Steps:
     Step 1: Immediate actions (0-30 days)
     Step 2: Short-term initiatives (1-3 months)
     Step 3: Long-term strategy (3-12 months)
   
7. NEXT STEPS
   - FollowupBlock:
     * "View detailed competitive analysis"
     * "Download raw data"
     * "Schedule consultation"

REQUIREMENTS:
- Use data from ALL context bundles
- Reference specific sources with citations
- All charts use {{PRIMARY_COLOR}} color scheme
- Include specific numbers and percentages
- Partner cards only shown if partners exist in context
- All recommendations must be actionable
- Link to source URLs where relevant

STYLE:
- Tone: Professional, analytical
- Audience: Business decision-makers
- Length: Comprehensive but scannable
- Emphasis: Data-driven insights, actionable recommendations

FORMATTING:
- Use semantic heading hierarchy
- Consistent spacing between sections
- Responsive grid layouts
- Mobile-friendly visualizations
```

---

### Testing Your Prompts

**Iterative Refinement Process:**

1. **Start Simple**
   ```
   Version 1: Basic structure with headings and one chart
   Test: Does it generate?
   ```

2. **Add Components**
   ```
   Version 2: Add Grid layout and multiple charts
   Test: Does layout work correctly?
   ```

3. **Add Conditionals**
   ```
   Version 3: IF/ELSE logic for different scenarios
   Test: Do conditionals execute correctly?
   ```

4. **Add Styling**
   ```
   Version 4: Color schemes, fonts, spacing
   Test: Does it match brand guidelines?
   ```

5. **Add Interactivity**
   ```
   Version 5: Buttons, FollowupBlocks, links
   Test: Are interactions working?
   ```

---

### Common Pitfalls

#### Pitfall #1: Too Many Components
❌ **Problem**: 50 charts in one report
✅ **Solution**: 5-10 charts maximum, each telling a unique story

#### Pitfall #2: Unclear Instructions
❌ **Problem**: "Create a chart showing data"
✅ **Solution**: "Create a BarChart with quarterly revenue data from context, sorted descending, using primary color"

#### Pitfall #3: Ignoring Context
❌ **Problem**: Generic report ignoring provided context bundles
✅ **Solution**: Explicitly reference context data: "Using data from [context bundle title]..."

#### Pitfall #4: Inconsistent Styling
❌ **Problem**: Mix of colors, fonts, spacing
✅ **Solution**: Use template variables: {{PRIMARY_COLOR}}, {{BRAND_FONT}}

#### Pitfall #5: No Mobile Consideration
❌ **Problem**: 5-column grid
✅ **Solution**: Max 3 columns (auto-stacks on mobile)

---

## Quick Reference

### Model Selection
- **Standard reports**: GPT-5 (380K/128K)
- **Large context**: GPT-4.1 (1M/32K)
- **Fast generation**: Claude Sonnet 4 (180K/64K)
- **Budget**: Claude Haiku (180K/8K)

### Component Selection
- **Comparisons**: BarChart, RadarChart
- **Trends**: LineChart, AreaChart, MiniChart
- **Proportions**: PieChart, RadialChart
- **Progress**: RadialChart
- **Multi-dimensional**: RadarChart
- **Layout**: Grid, Divider
- **Text**: Heading, Paragraph, Markdown
- **Actions**: Button, FollowupBlock

### Layout Patterns
- **Linear**: Single column, top to bottom
- **Split**: 2-column grid (60/40 or 50/50)
- **Dashboard**: 3-column grid
- **Mixed**: Combination of above

### Partner Matching
- Min partners: 5
- Max partners: 10
- Priority: Tag matches
- Fallback: Weighted score

---

## Additional Resources

- [Thesys API Documentation](https://docs.thesys.dev)
- [Component Library](https://docs.thesys.dev/library/visualize-data)
- [Google Sheets API](https://developers.google.com/sheets/api)
- Internal: `/admin/prompts` - Manage system prompts
- Internal: `/admin/partners` - Manage partners database

---

*Last updated: 2025-01-15*
