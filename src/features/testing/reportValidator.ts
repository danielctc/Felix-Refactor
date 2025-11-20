import { supabase } from "@/integrations/supabase/client";
import { ValidationResult } from "./types";

/**
 * Validates a generated report's structure and content
 */
export async function validateReport(reportSlug: string): Promise<ValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  try {
    // Fetch the report from database
    const { data: report, error } = await supabase
      .from('report')
      .select('*')
      .eq('slug', reportSlug)
      .single();

    if (error || !report) {
      errors.push(`Failed to fetch report: ${error?.message || 'Report not found'}`);
      return {
        valid: false,
        errors,
        warnings,
        checklist: {
          hasContent: false,
          hasTitle: false,
          hasValidStructure: false,
          generatedSuccessfully: false,
        },
      };
    }

    // Check basic requirements
    const hasTitle = !!report.title;
    const hasContent = !!report.content;
    const hasValidStructure = typeof report.content === 'object';
    const generatedSuccessfully = report.status === 'published';

    if (!hasTitle) {
      errors.push('Report missing title');
    }

    if (!hasContent) {
      errors.push('Report missing content');
    }

    if (!hasValidStructure) {
      errors.push('Report content is not a valid JSON object');
    }

    if (!generatedSuccessfully) {
      errors.push(`Report status is '${report.status}' instead of 'published'`);
      if (report.error_message) {
        errors.push(`Generation error: ${report.error_message}`);
      }
    }

    // Analyze content structure if available
    let metadata: any = {};
    if (hasContent && hasValidStructure) {
      const content = report.content as any;
      
      // Count sections
      const sections = content.sections || [];
      metadata.sectionCount = sections.length;
      
      if (sections.length === 0) {
        warnings.push('Report has no sections');
      }

      // Check for charts
      metadata.hasCharts = sections.some((s: any) => 
        s.type === 'chart' || s.charts?.length > 0
      );

      // Estimate word count
      const textContent = JSON.stringify(content);
      metadata.wordCount = textContent.split(/\s+/).length;

      if (metadata.wordCount < 100) {
        warnings.push('Report seems too short (< 100 words)');
      }
    }

    const valid = errors.length === 0 && generatedSuccessfully;

    return {
      valid,
      errors,
      warnings,
      checklist: {
        hasContent,
        hasTitle,
        hasValidStructure,
        generatedSuccessfully,
      },
      metadata,
    };

  } catch (error) {
    errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    return {
      valid: false,
      errors,
      warnings,
      checklist: {
        hasContent: false,
        hasTitle: false,
        hasValidStructure: false,
        generatedSuccessfully: false,
      },
    };
  }
}

/**
 * Waits for a report to finish generating (with timeout)
 */
export async function waitForReportCompletion(
  reportSlug: string,
  timeoutMs: number = 180000 // 3 minutes
): Promise<{ completed: boolean; status: string; error?: string }> {
  const startTime = Date.now();
  const pollInterval = 2000; // Check every 2 seconds

  while (Date.now() - startTime < timeoutMs) {
    const { data: report, error } = await supabase
      .from('report')
      .select('status, error_message')
      .eq('slug', reportSlug)
      .single();

    if (error) {
      return { completed: false, status: 'error', error: error.message };
    }

    if (report.status === 'published') {
      return { completed: true, status: 'published' };
    }

    if (report.status === 'failed') {
      return { 
        completed: false, 
        status: report.status, 
        error: report.error_message || 'Unknown error' 
      };
    }

    // Wait before next poll
    await new Promise(resolve => setTimeout(resolve, pollInterval));
  }

  return { completed: false, status: 'timeout', error: 'Report generation timed out' };
}
