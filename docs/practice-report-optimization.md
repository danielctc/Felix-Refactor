# Practice Report Optimization Guide

## Overview

Practice reports in the system face a critical constraint: the Thesys API truncates responses at approximately 40,000 characters. When prompt requirements exceed this limit, the AI's response gets cut off mid-generation, resulting in incomplete reports with missing sections and charts.

### The Problem

Original practice report prompts requested:
- **16+ charts** across all sections
- **300-400 words** per major section
- **150-200 words** per minor section
- Total estimated output: **45K-50K characters**

Result: Consistent truncation and incomplete reports.

### The Solution

Reduce content requirements by **~40%** to stay within the 40K character limit:
- **10-12 charts** total (down from 16+)
- **200-250 words** per major section (down from 300-400)
- **100-150 words** per minor section (down from 150-200)
- Total estimated output: **25K-30K characters** (safe zone)

### Proven Success: Agile & Scrum Case Study

The `practicePromptEnhancer.ts` file was optimized following this formula, resulting in:
- ✅ Complete report generation
- ✅ All sections rendered
- ✅ 10-12 charts displayed correctly
- ✅ No truncation errors
- ✅ `processing_status: completed` in database

---

## Optimization Formula

### Target Metrics Per Section

| Section Type | Original | Optimized | Reduction |
|-------------|----------|-----------|-----------|
| **Major sections** (Overview, Implementation, Roadmap) | 300-400 words | 200-250 words | ~40% |
| **Minor sections** (Benefits, Challenges, Tools) | 150-200 words | 100-150 words | ~35% |
| **Charts per major section** | 4-5 charts | 2-3 charts | ~40% |
| **Total charts** | 16+ charts | 10-12 charts | ~35% |
| **Total response size** | 45K-50K chars | 25K-30K chars | ~40% |

### Chart Density Guidelines

```typescript
// Set in prompt enhancer file
const chartDensity = 10; // NOT 16+

// Distribution across sections:
- Overview: 2 charts
- Current State: 2 charts
- Implementation: 2-3 charts
- Roadmap: 2-3 charts
- Benefits/Challenges: 1-2 charts
```

---

## Step-by-Step Application Process

### Step 1: Create Prompt Enhancer File

**Location:** `src/features/report-wizard/<practice>PromptEnhancer.ts`

**Template:** Use `practicePromptEnhancer.ts` as the baseline

```typescript
// Example structure
export function enhance<Practice>Prompt(config: PracticeEnhancementConfig): string {
  return `
# <PRACTICE AREA> Report Generation - OPTIMIZED

**CRITICAL LIMITS:**
- Maximum response length: 30,000 characters
- Total charts: 10-12 maximum
- Word count per section: See below

## CONTENT REQUIREMENTS

### 1. PRACTICE OVERVIEW (200-250 words)
Generate 2 chart visualizations:
- Chart 1: [specific chart type]
- Chart 2: [specific chart type]

### 2. CURRENT STATE ASSESSMENT (200-250 words)
Generate 2 chart visualizations:
- Chart 1: [specific chart type]
- Chart 2: [specific chart type]

// ... continue for all sections

**FINAL REQUIREMENT:** Aim for 25,000-30,000 total characters.
`;
}
```

### Step 2: Configure Section Requirements

Apply the optimization formula to each section:

#### Before (Caused Truncation)
```typescript
### ADOPTION ROADMAP & TIMELINE (800+ words)

Provide a comprehensive, multi-phase implementation roadmap:
- Detailed timelines for each phase
- Resource requirements and team structures
- Risk mitigation strategies
- Success metrics and KPIs

Generate 4-5 detailed timeline charts showing:
- Phase-by-phase progression
- Resource allocation over time
- Milestone tracking
- Dependency mapping
- Critical path analysis
```

#### After (Optimized)
```typescript
### ADOPTION ROADMAP & TIMELINE (200-250 words)

Provide a practical implementation roadmap covering:
- Key phases and timelines
- Resource requirements
- Success metrics

Generate 2-3 timeline visualizations:
- Phase progression chart
- Milestone timeline
- Resource allocation
```

### Step 3: Test Generation

1. **Trigger report generation:**
   ```typescript
   // In report wizard, select:
   - Report Type: Practice Report
   - Practice Area: <Your Practice>
   - Detail Level: Comprehensive (to test max load)
   ```

2. **Monitor edge function logs:**
   ```bash
   # Check for truncation warnings
   [build] Response length: 28,543 characters ✅
   [build] Chart count: 11 ✅
   ```

3. **Verify database status:**
   ```sql
   SELECT processing_status, processing_error 
   FROM reports 
   WHERE slug = 'practice-<area>-*'
   ORDER BY created_at DESC 
   LIMIT 1;
   
   -- Expected: processing_status = 'completed'
   ```

4. **Review frontend output:**
   - All sections rendered?
   - All charts displayed?
   - No "content cut off" indicators?

### Step 4: Adjust If Needed

**Still truncating?** → Reduce by another 20%
```typescript
// Reduce word counts
Major sections: 200-250 → 150-200 words
Minor sections: 100-150 → 80-120 words
Charts: 10-12 → 8-10 charts
```

**Too short?** → Increase by 10% and retest
```typescript
// Increase slightly
Major sections: 200-250 → 220-270 words
Minor sections: 100-150 → 110-160 words
Charts: 10-12 → 11-13 charts
```

---

## Practice Area Checklist

Apply this optimization to all practice areas:

- [x] **Agile & Scrum** (Complete - proven working)
- [ ] **DevOps & CI/CD**
- [ ] **Cloud Migration**
- [ ] **Security & Compliance**
- [ ] **Data Analytics**
- [ ] **API Management**
- [ ] **Microservices Architecture**
- [ ] **Testing & QA**
- [ ] **Site Reliability Engineering (SRE)**
- [ ] **Digital Transformation**
- [ ] **Customer Experience (CX)**
- [ ] **Change Management**

---

## Code Examples

### Full Prompt Enhancer Structure

```typescript
export interface PracticeEnhancementConfig {
  practiceArea: string;
  maturityLevel?: string;
  organizationSize?: string;
  challenges?: string[];
  timeline?: string;
  additionalContext?: string;
}

export function enhancePracticePrompt(
  config: PracticeEnhancementConfig
): string {
  return `
# ${config.practiceArea} Practice Report - COMPREHENSIVE ANALYSIS

**CRITICAL RESPONSE LIMITS:**
- Maximum total response: 30,000 characters
- Total charts: 10-12 across all sections
- Use C1 component system for all visualizations

---

## SECTION 1: PRACTICE OVERVIEW (200-250 words)

**Content Requirements:**
- Brief introduction to ${config.practiceArea}
- Core principles and methodologies
- Industry context and relevance

**Chart Requirements (2 visualizations):**

1. **Maturity Model Chart** (RadialProgress or StackedBar):
   - Current maturity: ${config.maturityLevel || 'Level 2'}
   - Target maturity levels
   - Progression pathway

2. **Benefits Overview** (ComparisonGrid):
   - Business benefits
   - Technical benefits
   - Cultural benefits

---

## SECTION 2: CURRENT STATE ASSESSMENT (200-250 words)

**Content Requirements:**
- Assessment of current ${config.practiceArea} capabilities
- Identified gaps and challenges
- Organizational readiness

**Chart Requirements (2 visualizations):**

1. **Challenge Landscape** (HeatMap or StackedBar):
   - Technical challenges
   - Process challenges
   - Cultural challenges
   - Priority levels

2. **Capability Assessment** (Radar or ComparisonGrid):
   - People skills
   - Process maturity
   - Technology readiness
   - Culture alignment

---

## SECTION 3: IMPLEMENTATION STRATEGY (200-250 words)

**Content Requirements:**
- Step-by-step implementation approach
- Key success factors
- Resource requirements

**Chart Requirements (2-3 visualizations):**

1. **Implementation Timeline** (Gantt or Timeline):
   - Phase 1: Foundation (Months 1-3)
   - Phase 2: Expansion (Months 4-6)
   - Phase 3: Optimization (Months 7-12)

2. **Resource Allocation** (StackedBar):
   - Team composition
   - Budget distribution
   - Time allocation

3. **Success Metrics** (LineChart or RadialProgress):
   - KPIs and targets
   - Measurement framework

---

## SECTION 4: ADOPTION ROADMAP (200-250 words)

**Content Requirements:**
- Detailed timeline for ${config.timeline || '12-month'} period
- Milestones and deliverables
- Risk mitigation strategies

**Chart Requirements (2-3 visualizations):**

1. **Phase Progression** (Timeline or Gantt):
   - Key milestones
   - Dependencies
   - Critical path

2. **Maturity Evolution** (LineChart):
   - Maturity progression over time
   - Target vs. actual tracking

---

## SECTION 5: TOOLS & TECHNOLOGIES (100-150 words)

**Content Requirements:**
- Recommended tooling ecosystem
- Integration considerations
- Vendor evaluation

**Chart Requirements (1-2 visualizations):**

1. **Tool Landscape** (ComparisonGrid):
   - Tool categories
   - Leading solutions
   - Fit assessment

---

## QUALITY STANDARDS

1. **Conciseness:** Stay within word limits for each section
2. **Chart Focus:** Prioritize visual data over text descriptions
3. **Actionability:** Provide specific, implementable recommendations
4. **Consistency:** Use C1 component format for all charts

---

## FINAL VALIDATION

Before submitting response:
- [ ] Total character count < 30,000
- [ ] Total charts = 10-12
- [ ] All sections within word limits
- [ ] All charts use C1 component format
- [ ] Response is complete (not truncated)

\`;
}

export function buildPracticeContext(
  config: PracticeEnhancementConfig
): string {
  return \`
# USER CONTEXT

**Practice Area:** \${config.practiceArea}
**Current Maturity:** \${config.maturityLevel || 'Early stages'}
**Organization Size:** \${config.organizationSize || 'Mid-size enterprise'}
**Timeline:** \${config.timeline || '12 months'}

**Key Challenges:**
\${config.challenges?.map(c => \`- \${c}\`).join('\\n') || '- To be determined'}

**Additional Context:**
\${config.additionalContext || 'Standard implementation'}

**Deliverable:** A practical, actionable guide for implementing \${config.practiceArea} practices.
\`;
}
```

---

## Testing & Validation

### Database Checks

```sql
-- Check report status
SELECT 
  id,
  slug,
  title,
  processing_status,
  processing_error,
  LENGTH(content::text) as content_length,
  created_at
FROM reports 
WHERE slug LIKE 'practice-%'
ORDER BY created_at DESC 
LIMIT 5;

-- Expected output:
-- processing_status: 'completed'
-- content_length: 25000-35000 characters
-- processing_error: null
```

### Edge Function Logs

Look for these indicators in `/functions/build` logs:

✅ **Success indicators:**
```
[build] Report generation started for practice-agile-*
[build] Master prompt applied successfully
[build] AI response received: 28,543 characters
[build] Chart count: 11
[build] Processing complete
```

❌ **Failure indicators:**
```
[build] Response truncated at 40,000 characters
[build] Incomplete JSON detected
[build] Chart parsing failed
[build] Missing sections detected
```

### Frontend Validation

1. **Visual inspection:**
   - Navigate to `/d/<report-slug>`
   - Scroll through all sections
   - Verify all charts render correctly

2. **Chart rendering:**
   - Check C1 component structure in browser DevTools
   - Verify `chartData` objects are complete
   - Confirm no React errors in console

3. **Content completeness:**
   - All sections have content?
   - No "..." or truncation indicators?
   - Charts match section descriptions?

---

## Troubleshooting

### Issue: Still Truncating After Optimization

**Symptoms:**
- `processing_status: failed`
- `processing_error: "Response truncated"`
- Content cuts off mid-section

**Solutions:**
1. Reduce word counts by another 20%
2. Cut total charts to 8-10 (from 10-12)
3. Remove optional sections
4. Simplify chart requirements (fewer data points)

### Issue: Missing Sections in Output

**Symptoms:**
- Report generates successfully
- Some sections are empty or missing
- `processing_status: completed`

**Solutions:**
1. Check prompt structure (not word count issue)
2. Verify section headers match expected format
3. Ensure chart requirements are clear
4. Test with simpler chart types first

### Issue: Charts Not Rendering

**Symptoms:**
- Report content is complete
- Charts show blank or error
- Console shows C1 component errors

**Solutions:**
1. Validate C1 component structure:
   ```json
   {
     "chartData": {
       "data": [...],
       "header": {
         "props": { "heading": "...", "description": "..." },
         "component": "InlineHeader"
       }
     }
   }
   ```

2. Check chart type compatibility
3. Verify data array structure matches chart type
4. Review `SmartChartWrapper.tsx` for supported formats

### Issue: Build Errors (Deno TypeScript)

**Symptoms:**
- TypeScript errors in edge functions
- `Cannot find module 'https://deno.land/...'`
- `Cannot find name 'Deno'`

**Solutions:**
- **These are pre-existing type declaration issues**
- **They do NOT affect runtime execution**
- Edge functions deploy and run correctly despite these errors
- Safe to ignore during development

---

## Best Practices Summary

### DO:
✅ Use `practicePromptEnhancer.ts` as the baseline template  
✅ Apply the 40% reduction formula consistently  
✅ Set `chartDensity: 10-12` maximum  
✅ Test with "Comprehensive" detail level first  
✅ Monitor edge function logs during generation  
✅ Validate database `processing_status` after generation  
✅ Use C1 component format for all charts  
✅ Keep chart data structures simple  

### DON'T:
❌ Request more than 12 total charts  
❌ Exceed 250 words for major sections  
❌ Add optional "nice-to-have" content  
❌ Use complex nested chart structures  
❌ Ignore truncation warnings in logs  
❌ Skip testing before deploying  
❌ Modify working prompt structures unnecessarily  

---

## Summary: Maximizing Report Quality Within Limits

The key to successful practice report generation is **strategic content reduction**:

1. **Identify the constraint:** 40K character Thesys API limit
2. **Apply the formula:** Reduce all requirements by ~40%
3. **Prioritize charts:** Visual data over lengthy text
4. **Test thoroughly:** Verify completion before scaling
5. **Iterate carefully:** Small adjustments based on results

**Remember:** Less content done well beats truncated comprehensiveness.

The Agile & Scrum implementation proves this approach works—apply it consistently across all practice areas.

---

## Next Steps

1. **Immediate:** Apply optimization to DevOps & CI/CD next
2. **Short-term:** Update all 12 practice area prompts
3. **Long-term:** Consider dynamic word count adjustment based on section complexity
4. **Monitoring:** Track report generation success rates over time

For questions or issues, refer to:
- `src/features/report-wizard/practicePromptEnhancer.ts` (working example)
- `supabase/functions/build/index.ts` (generation logic)
- Edge function logs (real-time debugging)
