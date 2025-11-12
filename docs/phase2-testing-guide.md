# Phase 2 Implementation Testing Guide

## ✅ Automated Verification Complete

### Database Check
All three required wizards exist and are active:
- ✅ `vendor-assessment-comprehensive` 
- ✅ `technology-evaluation-comprehensive`
- ✅ `practice-report-comprehensive`

All have valid `form_schema` with multi-step sections and fields.

### Code Fixes Applied
- ✅ Fixed `.single()` to `.maybeSingle()` to handle missing data gracefully
- ✅ Simplified query construction to be more explicit
- ✅ Added debug logging for troubleshooting
- ✅ Query now properly chains: `select() -> eq(is_active) -> eq(slug) -> maybeSingle()`

## 🧪 Manual Testing Required

Since the screenshot tool cannot access auth-protected pages, the following tests must be done manually by an authenticated user:

### Test 1: Vendor Wizard
1. Log in to the application
2. Navigate to `/reports/new`
3. Click on "Vendor Report" card
4. **Expected**: Should load the "Vendor Assessment - Comprehensive" wizard
5. **Verify**: 
   - Multi-step form loads without errors
   - Can navigate through all steps
   - Form fields appear correctly
   - Can submit and generate a report

**Direct URL test**: `/reports/new?wizardSlug=vendor-assessment-comprehensive`

### Test 2: Technology Wizard
1. From `/reports/new`, click "Technology Report"
2. **Expected**: Should load "Technology Evaluation - Comprehensive" wizard
3. **Verify** same points as Test 1

**Direct URL test**: `/reports/new?wizardSlug=technology-evaluation-comprehensive`

### Test 3: Practice Wizard  
1. From `/reports/new`, click "Practice Report"
2. **Expected**: Should load "Practice Report - Comprehensive" wizard
3. **Verify** same points as Test 1

**Direct URL test**: `/reports/new?wizardSlug=practice-report-comprehensive`

### Test 4: Comparison Report (Legacy Form)
1. From `/reports/new`, click "Comparison Report"
2. **Expected**: Should still use the legacy `ComparisonReportForm` (no wizard)
3. **Verify**: 
   - Template selection appears
   - Multi-step form works
   - Can generate comparison reports

### Test 5: Custom Wizards Still Work
1. Navigate to any custom wizard (Agile, Cloud Repatriation, etc.)
2. **Expected**: All custom wizards continue to function normally
3. **Verify**: Can complete and submit custom wizard forms

## 📋 Success Criteria

All tests pass if:
- ✅ No "Failed to load custom wizard" errors
- ✅ Vendor/Technology/Practice reports load dynamic wizards
- ✅ Comparison reports use legacy form (temporary)
- ✅ All custom wizards (Agile, Cloud Repatriation) still work
- ✅ Reports generate successfully from all sources
- ✅ Console shows: `[ReportWizard] Loaded wizard for {type}: {name}`

## 🐛 Troubleshooting

### If "Failed to load custom wizard" error appears:

1. **Check browser console** for error details:
   - Look for `[ReportWizard] Query result for...` logs
   - Check if error is a permissions issue (RLS policy)
   - Verify the slug is correct in URL parameters

2. **Check database**:
   ```sql
   SELECT slug, is_active, is_published 
   FROM custom_wizards 
   WHERE slug IN (
     'vendor-assessment-comprehensive',
     'technology-evaluation-comprehensive', 
     'practice-report-comprehensive'
   );
   ```

3. **Check RLS policies**:
   - Ensure authenticated users can read from `custom_wizards` table
   - Verify `is_active = true` and `is_published = true` for the wizards

4. **Clear browser cache**:
   - Hard refresh (Ctrl+Shift+R / Cmd+Shift+R)
   - Clear localStorage
   - Try incognito/private browsing

## 📊 Test Results Template

After manual testing, document results:

| Test | Status | Notes |
|------|--------|-------|
| Vendor Wizard | ⬜ Pass / ❌ Fail | |
| Technology Wizard | ⬜ Pass / ❌ Fail | |
| Practice Wizard | ⬜ Pass / ❌ Fail | |
| Comparison Legacy | ⬜ Pass / ❌ Fail | |
| Custom Wizards | ⬜ Pass / ❌ Fail | |

## ✅ Next Steps After Testing

Once all tests pass:

1. **Update progress docs**:
   - Mark Phase 2 testing as complete in `docs/phase2-progress.md`
   - Update `docs/consolidation-implementation-status.md`

2. **Create comparison wizard** (Phase 2B):
   - Design JSON schema for comparison wizard
   - Insert into database
   - Update mapping to route to comparison wizard

3. **Delete legacy forms** (Phase 2C):
   - After comparison wizard works, delete:
     - `ComparisonReportForm.tsx`
     - `VendorReportForm.tsx`
     - `TechnologyReportForm.tsx`
     - `PracticeReportForm.tsx`
   - Remove unused imports from `ReportWizard.tsx`

4. **Celebrate** 🎉:
   - ~1,500 lines of code eliminated
   - Single form system for all report types
   - Easier to maintain and customize
