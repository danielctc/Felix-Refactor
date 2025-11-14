# Chart Placeholder Fix Implementation

## Problem Summary

Charts were not rendering in reports, showing raw placeholder text like `{{CHART_PLACEHOLDER:RadarChart:...}}` instead of actual visualizations.

### Root Causes

1. **Backend Chart Generation Failures**: The AI sometimes failed to generate all requested charts due to:
   - Token budget constraints
   - Complex chart requirements
   - Incomplete data context

2. **Frontend Matching Too Strict**: The `inlineChartPlaceholders` function required keyword matches, causing valid charts to be rejected even when chart types matched perfectly.

3. **No Fallback Handling**: When charts couldn't be matched, raw placeholder text appeared with no indication of what went wrong.

## Implemented Solutions

### 1. Frontend Improvements (`ThesysRenderer.tsx`)

#### Enhanced Chart Matching Algorithm
- **Before**: Required keyword match OR first of type (score threshold: any match)
- **After**: Improved scoring system with clear thresholds:
  - Type match: 100 points
  - Keyword bonus: up to 50 points (scaled by match ratio)
  - Minimum acceptable score: 75 points
  
```typescript
// Old logic
return score > 0 || titleKeywords.length === 0;

// New logic
let score = 0;
if (typeVariants.includes(chart.chartType)) {
  score += 100; // Type match
  const keywordBonus = (keywordScore / titleKeywords.length) * 50;
  score += keywordBonus;
}
// Accept if score >= 75
```

#### Fallback Rendering
When a placeholder can't be matched to any chart:
- Displays a styled alert component instead of raw text
- Shows chart type and title that was expected
- Provides actionable guidance to users
- Maintains professional appearance

```typescript
result.push({
  component: 'Alert',
  props: {
    variant: 'default',
    className: 'my-4 border-yellow-500/50 bg-yellow-500/5',
    children: [
      { component: 'AlertTitle', props: { children: '⚠️ Chart Unavailable' } },
      { component: 'AlertDescription', props: { 
        children: `The ${chartType} "${titlePattern}" could not be generated...`
      }}
    ]
  }
});
```

### 2. Backend Improvements (`build/index.ts`)

#### Improved Scoring System
- Increased type match score from 60 to 70 points
- Increased keyword match bonus from 40 to 50 points
- Added 15-point partial credit when keywords are missing
- Lowered acceptance threshold to 70 (type match alone is sufficient)

```typescript
// Type matching
if (normalizedPlaceholderType === normalizedChartType) {
  score += 70; // Up from 60
}

// Keyword matching
const keywordScore = Math.floor(overlapRatio * 50); // Up from 40
score += keywordScore;

// Partial credit
if (placeholderKeywords.length === 0 || chartKeywords.length === 0) {
  score += 15; // New: give credit even without keywords
}
```

#### Enhanced Logging
- Added explicit error logging for chart generation failures
- Improved console output for debugging chart matching
- Track which placeholders couldn't be matched

```typescript
if (bestMatch >= 0 && meetsThreshold) {
  console.log(`[Build] ✓ Matched "${placeholder.title}" to chart ${bestMatch + 1} (score: ${bestScore})`);
} else {
  console.error(`[Build] CHART_GENERATION_FAILURE: Could not match placeholder "${placeholder.type}:${placeholder.title}"`);
}
```

### 3. Admin Audit Tool (`/admin/chart-audit`)

New page for administrators to:
- Scan all reports for unresolved placeholders
- View detailed list of missing charts per report
- See summary statistics (reports with issues vs healthy)
- Quick links to view and fix problematic reports
- Real-time scanning with progress indicators

**Access**: Navigate to `/admin/chart-audit`

**Features**:
- One-click scanning of last 100 reports
- Visual breakdown of issues found
- Direct links to problematic reports
- Guidance on how to fix issues

## Testing & Verification

### How to Test
1. Navigate to a report with missing charts (e.g., IBM Power report)
2. Check browser console for detailed matching logs
3. Verify fallback alerts appear for truly missing charts
4. Run the chart audit tool to scan all reports

### Expected Behavior

**Scenario 1: Chart exists and matches**
- Chart renders correctly in place of placeholder
- Console shows: `[ChartPlacement] ✓ Inserting chart: RadarChartV2 (score: 125)`

**Scenario 2: Chart exists but matching fails**
- Yellow alert box appears with helpful message
- Console shows: `[ChartPlacement] ✗ No chart match for "..." (best score: 50)`

**Scenario 3: Chart never generated**
- Alert box informs user chart is unavailable
- Suggests regenerating report with more context

## Monitoring & Metrics

### Key Logs to Watch

**Frontend logs** (browser console):
```
[ChartPlacement] Starting chart placement process
[ChartPlacement] Total charts found: 5
[ChartPlacement] Found placeholder: type=RadarChart, title="Maturity assessment"
[ChartPlacement] ✓ Inserting chart: RadarChartV2 (score: 125)
```

**Backend logs** (edge function logs):
```
[Build] Chart Merge Summary:
[Build] - Found 4 placeholders
[Build] - Available charts: 4
[Build] ✓ Matched "Maturity assessment" to chart 1 (score: 130)
[Build] Successfully matched 4/4 placeholders
```

**Error indicators**:
```
[Build] CHART_GENERATION_FAILURE: Could not match placeholder "BarChart:TCO components"
```

### Success Metrics
- Placeholder match rate: Target 100%
- Reports with unresolved placeholders: Target 0
- Chart generation time: Monitor via build logs
- User regeneration requests: Track frequency

## Future Enhancements

### Short-term (Next Sprint)
1. Add "Regenerate Charts" button to reports
2. Implement pre-generation validation
3. Show placeholder count in report metadata
4. Add webhook for chart generation failures

### Medium-term (Next Month)
1. Chart quality scoring system
2. Automatic retry for failed chart generation
3. Chart template library
4. A/B testing for chart generation prompts

### Long-term (Roadmap)
1. User-editable chart configurations
2. Interactive chart builder
3. Chart versioning and rollback
4. Predictive chart requirement analysis

## Troubleshooting Guide

### Issue: Placeholders still appearing

**Check**:
1. Run chart audit tool to identify affected reports
2. Check backend logs for `CHART_GENERATION_FAILURE` errors
3. Verify chart generation token budget
4. Ensure chart requirements align with available data

**Solution**:
1. Regenerate report with more detailed context
2. Select different report sections
3. Reduce number of requested charts
4. Check if data source is accessible

### Issue: Wrong charts matching

**Check**:
1. Frontend console logs for scoring details
2. Chart titles and placeholder titles
3. Keyword extraction from both sides

**Solution**:
1. Improve chart title clarity in backend prompts
2. Add more descriptive keywords to placeholders
3. Adjust matching threshold if needed

### Issue: Performance degradation

**Check**:
1. Number of charts being processed
2. Chart data size
3. Component tree depth

**Solution**:
1. Implement pagination for large reports
2. Lazy-load charts
3. Optimize chart data structures

## Related Documentation

- [Chart Rendering Best Practices](./chart-rendering-best-practices.md)
- [Chart Optimization Guide](./chart-optimization-guide.md)
- [Build Request Schema](./build-request-schema.md)

## Deployment Notes

### Code Changes
- Frontend: `src/components/report-studio/ThesysRenderer.tsx`
- Backend: `supabase/functions/build/index.ts`
- New page: `src/pages/admin/ChartAudit.tsx`
- Router: `src/App.tsx`

### Database Changes
None required - uses existing `report` table

### Environment Variables
None required - uses existing configuration

### Rollback Plan
If issues arise, revert to previous version of `ThesysRenderer.tsx` and `build/index.ts`. The chart audit tool is standalone and can be disabled by removing its route.

## Success Criteria

✅ Placeholder match rate > 95%
✅ Fallback alerts render cleanly
✅ Audit tool identifies problematic reports
✅ Console logs provide clear debugging info
✅ No raw placeholder text in production reports
✅ Chart generation failures logged for analysis

## Contact

For issues or questions about this implementation:
- Check edge function logs in Supabase dashboard
- Review browser console for frontend matching details
- Use the chart audit tool for system-wide analysis
- Consult related documentation for context
