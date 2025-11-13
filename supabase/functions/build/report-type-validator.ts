/**
 * Report Type Validation for Build Function
 * Phase 1: Fix regeneration validation
 */

import type { SupabaseClient } from "@supabase/supabase-js";

export interface ReportTypeValidationResult {
  isValid: boolean;
  correctedType?: string;
  wizardType?: string;
  needsUpdate: boolean;
  message: string;
}

/**
 * Validates and corrects report_type on regeneration
 * This prevents content contamination from using wrong report types
 */
export async function validateAndCorrectReportType(
  supabase: SupabaseClient,
  existingReport: any,
  requestId: string
): Promise<ReportTypeValidationResult> {
  // If no wizard_id, can't validate
  if (!existingReport.wizard_id) {
    return {
      isValid: true,
      needsUpdate: false,
      message: "No wizard_id - using existing report_type"
    };
  }

  try {
    // Fetch current wizard configuration
    const { data: wizard, error } = await supabase
      .from('custom_wizards')
      .select('wizard_type')
      .eq('id', existingReport.wizard_id)
      .single();

    if (error || !wizard) {
      console.warn(`[${requestId}] ⚠️ Could not fetch wizard for validation:`, error?.message);
      return {
        isValid: true,
        needsUpdate: false,
        message: "Could not fetch wizard - using existing report_type"
      };
    }

    // Check if report_type matches wizard_type
    if (existingReport.report_type !== wizard.wizard_type) {
      console.warn(
        `[${requestId}] ⚠️ REPORT TYPE MISMATCH DETECTED:`,
        `\n  Report: ${existingReport.slug}`,
        `\n  Current report_type: ${existingReport.report_type}`,
        `\n  Wizard wizard_type: ${wizard.wizard_type}`,
        `\n  ACTION: Will update report_type before regeneration`
      );

      return {
        isValid: false,
        correctedType: wizard.wizard_type,
        wizardType: wizard.wizard_type,
        needsUpdate: true,
        message: `Type mismatch: ${existingReport.report_type} → ${wizard.wizard_type}`
      };
    }

    console.log(`[${requestId}] ✅ Report type validation passed: ${existingReport.report_type}`);
    return {
      isValid: true,
      needsUpdate: false,
      message: "Report type matches wizard type"
    };

  } catch (error) {
    console.error(`[${requestId}] ❌ Error validating report type:`, error);
    return {
      isValid: true,
      needsUpdate: false,
      message: "Validation error - using existing report_type"
    };
  }
}

/**
 * Updates report_type in database and marks for potential regeneration
 */
export async function updateReportType(
  supabase: SupabaseClient,
  reportId: string,
  newReportType: string,
  requestId: string
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('report')
      .update({
        report_type: newReportType,
        updated_at: new Date().toISOString()
      })
      .eq('id', reportId);

    if (error) {
      console.error(`[${requestId}] ❌ Failed to update report_type:`, error);
      return false;
    }

    console.log(`[${requestId}] ✅ Updated report_type to: ${newReportType}`);
    return true;

  } catch (error) {
    console.error(`[${requestId}] ❌ Error updating report type:`, error);
    return false;
  }
}

/**
 * Generates isolation instructions to prevent cross-contamination
 */
export function generateContentIsolationInstructions(subject: string): string {
  return `
CRITICAL CONTENT ISOLATION RULES:

1. Generate content EXCLUSIVELY about: ${subject}
2. DO NOT reference, mention, or include examples from other products/technologies
3. DO NOT reuse content from previous reports  
4. Start fresh with dedicated research about ${subject}
5. If you don't have specific information about ${subject}, say so rather than using generic examples

STRICTLY FORBIDDEN CONTENT:
- IBM Power, IBM i, AS/400
- IP Fabric, IPF
- Cisco DNA Center
- VMware vSphere
- Any other technology or product not explicitly related to ${subject}

VALIDATION: Before completing, verify that:
✓ All content is specifically about ${subject}
✓ No references to unrelated products appear anywhere
✓ Examples and case studies are relevant to ${subject}
✓ Technical details match ${subject}'s actual capabilities
`;
}
