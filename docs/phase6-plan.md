# Phase 6: Enhanced Wizard Features - PLAN

## Overview
Add advanced features to the unified `custom_wizards` system to improve discoverability, user experience, and analytics.

## Goals
1. **Featured Wizards**: Restore ability to highlight specific wizards on the dashboard
2. **Usage Tracking**: Track wizard usage for analytics and popularity sorting
3. **Enhanced Discovery**: Improve wizard categorization and search

## Proposed Changes

### 1. Database Schema Updates

Add new columns to `custom_wizards` table:

```sql
ALTER TABLE custom_wizards
  ADD COLUMN is_featured BOOLEAN DEFAULT false,
  ADD COLUMN featured_order INTEGER,
  ADD COLUMN usage_count INTEGER DEFAULT 0,
  ADD COLUMN last_used_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN icon_name TEXT DEFAULT 'Wand2',
  ADD COLUMN tags TEXT[] DEFAULT '{}';

-- Index for featured wizards
CREATE INDEX idx_custom_wizards_featured 
  ON custom_wizards(is_featured, featured_order) 
  WHERE is_featured = true;

-- Index for usage tracking
CREATE INDEX idx_custom_wizards_usage 
  ON custom_wizards(usage_count DESC, last_used_at DESC);
```

### 2. Code Updates

#### A. useWizardTemplates Hook Enhancement
- Add featured filtering option
- Add usage count sorting
- Add tag-based filtering

#### B. DashboardQuickActions Component
- Show featured wizards prominently
- Sort by featured_order when displaying featured wizards
- Display usage statistics (optional badge)

#### C. AdminCustomWizards Enhancement
- Add featured checkbox and order input
- Add icon selector
- Add tags input
- Show usage statistics in table

#### D. ReportTemplates Page
- Add "Popular" filter based on usage_count
- Show usage badges on wizard cards

### 3. Usage Tracking Implementation

Create utility function to track wizard usage:

```typescript
// src/features/custom-wizards/trackWizardUsage.ts
export async function trackWizardUsage(wizardId: string) {
  const { error } = await supabase
    .from('custom_wizards')
    .update({
      usage_count: sql`usage_count + 1`,
      last_used_at: new Date().toISOString()
    })
    .eq('id', wizardId);
  
  if (error) {
    console.error('Failed to track wizard usage:', error);
  }
}
```

Call this function when:
- User selects a wizard from dashboard
- User starts report generation from a wizard

## Benefits

### User Experience:
- ✅ Featured wizards guide new users to popular/recommended options
- ✅ Usage statistics help users discover popular wizards
- ✅ Better visual hierarchy with featured placement
- ✅ Icon customization makes wizards more recognizable

### Admin Experience:
- ✅ Control over which wizards to promote
- ✅ Analytics on wizard popularity
- ✅ Better wizard organization with tags

### Analytics:
- ✅ Track which wizards are most popular
- ✅ Identify underused wizards for improvement/removal
- ✅ Measure feature adoption

## Implementation Order

1. **Database Migration** (highest priority)
   - Add new columns to custom_wizards
   - Create indexes for performance

2. **Backend Tracking** (core functionality)
   - Create trackWizardUsage utility
   - Integrate into report creation flow

3. **Frontend Display** (user-facing)
   - Update DashboardQuickActions for featured display
   - Update ReportTemplates for usage display

4. **Admin Management** (admin-facing)
   - Add featured controls to AdminCustomWizards
   - Add icon picker and tags input

## Estimated Impact

- **Code Addition**: ~300 lines
- **Code Reduction**: ~50 lines (removing workarounds)
- **User Experience**: High improvement
- **Admin Utility**: High improvement

## Success Criteria

- [ ] Featured wizards display prominently on dashboard
- [ ] Usage counts increment when wizards are used
- [ ] Admins can mark/unmark wizards as featured
- [ ] Popular wizards sort to top in templates page
- [ ] No performance degradation
- [ ] All existing functionality preserved

---

**Phase Start Date**: 2025-01-12
**Status**: Planning
**Dependencies**: Phase 1-5 complete
