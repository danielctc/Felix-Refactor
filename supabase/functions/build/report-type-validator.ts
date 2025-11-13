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
 * Detects content contamination from other products/technologies
 */
export function detectContentContamination(
  content: any,
  expectedSubject: string
): {
  isContaminated: boolean;
  contaminants: string[];
  confidence: 'high' | 'medium' | 'low';
  details: string;
} {
  const contentStr = JSON.stringify(content).toLowerCase();
  const subjectLower = expectedSubject.toLowerCase();
  
  // List of common contaminant products/technologies
  const forbiddenTerms = [
    { term: 'ibm power', variants: ['power10', 'power11', 'ibm i', 'as/400', 'power systems'] },
    { term: 'ip fabric', variants: ['ipf', 'ip fabric topology'] },
    { term: 'cisco dna center', variants: ['cisco dna', 'dna center'] },
    { term: 'vmware vsphere', variants: ['vsphere', 'vmware esxi'] },
    { term: 'sap hana', variants: ['sap s/4hana'] },
    { term: 'oracle database', variants: ['oracle db', 'oracle rac'] }
  ];
  
  const detected: string[] = [];
  let totalMatches = 0;
  
  for (const { term, variants } of forbiddenTerms) {
    // Skip if this term is actually the subject we're generating for
    if (subjectLower.includes(term) || term.includes(subjectLower)) {
      continue;
    }
    
    // Check main term
    if (contentStr.includes(term)) {
      detected.push(term);
      totalMatches += (contentStr.match(new RegExp(term, 'g')) || []).length;
    }
    
    // Check variants
    for (const variant of variants) {
      if (contentStr.includes(variant.toLowerCase())) {
        if (!detected.includes(term)) {
          detected.push(term);
        }
        totalMatches += (contentStr.match(new RegExp(variant.toLowerCase(), 'g')) || []).length;
      }
    }
  }
  
  // Determine confidence level based on number of matches
  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (totalMatches >= 5) {
    confidence = 'high';
  } else if (totalMatches >= 2) {
    confidence = 'medium';
  }
  
  return {
    isContaminated: detected.length > 0,
    contaminants: detected,
    confidence,
    details: detected.length > 0 
      ? `Found ${totalMatches} references to: ${detected.join(', ')}. Expected only: ${expectedSubject}`
      : 'No contamination detected'
  };
}

/**
 * Generates isolation instructions to prevent cross-contamination
 */
export function generateContentIsolationInstructions(subject: string): string {
  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ CRITICAL CONTENT ISOLATION REQUIREMENT ⚠️
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

EXCLUSIVE SUBJECT: "${subject}"

YOU MUST generate content EXCLUSIVELY about "${subject}".

ABSOLUTELY FORBIDDEN - DO NOT MENTION:
❌ IBM Power, IBM i, IBM AS/400, Power10, Power11
❌ IP Fabric, IPF, Cisco DNA Center
❌ VMware vSphere, HPE, Dell EMC
❌ SAP HANA, Oracle Database
❌ Any other product, vendor, or technology UNLESS it directly relates to "${subject}"

REQUIREMENTS:
✅ All examples must be specific to "${subject}"
✅ All case studies must involve "${subject}"
✅ All technical details must match "${subject}"'s actual capabilities
✅ All comparisons must be in the context of "${subject}"
✅ Include SocialSentimentCard with Reddit/HackerNews/forum comments (min 3 per sentiment)
✅ Include minimum 2000 words of detailed analysis
✅ Include specific data points, statistics, metrics with citations [1], [2]
✅ Include at least 1 detailed case study or implementation example
✅ Include cost breakdowns with specific GBP amounts
✅ Include skills/team requirements and implementation timeline

If you don't have specific information about "${subject}", clearly state "Information not available" rather than using examples from other technologies.

VALIDATION CHECK: Before completing, verify that:
1. The report title contains "${subject}" (not any other product)
2. All content is specifically about "${subject}"
3. No forbidden products are mentioned anywhere
4. All examples are relevant to "${subject}"
5. Social sentiment data is included
6. Report meets quality minimums (2000+ words, citations, case studies)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}
