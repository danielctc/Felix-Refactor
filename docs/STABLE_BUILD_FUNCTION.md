# Stable Build Function - DO NOT MODIFY

## Overview
This document marks the build function as a stable, production-ready integration with Perplexity AI that should not be casually modified.

## Core Components

### 1. Chart Generation Pipeline
- **Location**: `supabase/functions/build/index.ts`
- **Status**: ✅ Stable
- **Key Features**:
  - GPT-5 generates content with chart placeholders
  - Claude generates charts matching exact placeholder titles
  - Automatic retry with 70% threshold
  - Fuzzy matching with score threshold of 20

### 2. Adoption Data Processing
- **Location**: `supabase/functions/build/index.ts` (processAdoptionCurvesData)
- **Status**: ✅ Stable
- **Key Features**:
  - Extracts JSON from markdown code fences
  - Handles raw JSON and mixed text formats
  - Converts to AdoptionCurves component

### 3. Client-Side Rendering
- **Location**: `src/components/report-studio/ThesysRenderer.tsx`
- **Status**: ✅ Stable
- **Key Features**:
  - Detects AdoptionCurves placeholders
  - Removes placeholder text before JSON extraction
  - Renders adoption curves with benchmarks

### 4. Tool Integration
- **Location**: `supabase/functions/build/tool-integration.ts`
- **Status**: ✅ Stable
- **Key Features**:
  - Perplexity Sonar Pro for real-time intelligence
  - Adoption stage analysis for technology reports
  - Benchmark comparison data

## Perplexity Integration

The build function uses **Perplexity Sonar Pro** as the sole intelligence source:
- Model: `sonar-pro`
- Purpose: Real-time market intelligence, pricing, features, and competitive analysis
- Location: `enrichReportWithTools()` in `tool-integration.ts`

## Critical Rules

⚠️ **DO NOT**:
- Modify chart generation thresholds without testing
- Change placeholder regex patterns
- Remove adoption data processing logic
- Alter Perplexity API integration

✅ **DO**:
- Test changes in a separate branch
- Document any modifications thoroughly
- Maintain backward compatibility
- Monitor edge function logs

## Testing

Before modifying this system:
1. Generate a technology report (tests full pipeline)
2. Check edge function logs for placeholder extraction
3. Verify chart matching scores
4. Confirm adoption curves render correctly

## Last Stable Version
Date: 2025-01-12 (00:06 UTC)
Commit: Auto-synced via Lovable GitHub integration
Tested: ✅ Charts appearing, Adoption data rendering
Recent Fixes:
- Fixed chart matching to require type match (RadarChart won't match LineChart)
- Fixed adoption benchmarks JSON parsing to handle Perplexity commentary
- Raised matching threshold to 60 points (type match 40 + keyword overlap 20+)

## Support
For issues or questions about this integration, check:
- Edge function logs: `supabase/functions/build/index.ts`
- Network requests for dashboard data
- Console logs in ThesysRenderer
