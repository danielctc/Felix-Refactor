/**
 * Extracts the proper subject for a report based on wizard type and form data.
 * 
 * The subject should be the PRIMARY entity being analyzed (e.g., "Juniper Networks"),
 * NOT the report title (e.g., "Juniper Networks Report").
 * 
 * This fixes the issue where report titles were being used throughout reports
 * instead of the actual vendor/technology/practice name.
 */

interface SubjectExtractionResult {
  subject: string;
  title: string;
}

/**
 * Field names that represent the primary subject/entity for each report type
 */
const SUBJECT_FIELD_PRIORITY: Record<string, string[]> = {
  vendor: [
    'vendorName',
    'vendor_name',
    'vendor-name',
    'companyName',
    'company_name',
    'company-name',
    'organizationName',
    'organization_name',
  ],
  technology: [
    'technologyName',
    'technology_name',
    'technology-name',
    'techName',
    'tech_name',
    'productName',
    'product_name',
    'product-name',
    'platformName',
    'platform_name',
  ],
  practice: [
    'practiceName',
    'practice_name',
    'practice-name',
    'practiceArea',
    'practice_area',
    'practice-area',
    'methodology',
    'framework',
  ],
  comparison: [
    'entities',  // PRIORITY: comma-separated list of items to compare
    'comparisonSubject',
    'comparison_subject',
    'primaryVendor',
    'primary_vendor',
    'vendorName',
    'vendor_name',
  ],
};

/**
 * Field names that represent the report title
 */
const TITLE_FIELD_PRIORITY = [
  'reportName',
  'report_name',
  'report-name',
  'projectName',
  'project_name',
  'project-name',
  'title',
  'name',
];

/**
 * Extracts the proper subject and title from wizard form data.
 * 
 * @param wizardData - The form data from the wizard
 * @param wizardType - The type of report (vendor, technology, practice, etc.)
 * @param wizardName - The wizard's display name (fallback)
 * @returns Object containing the extracted subject and title
 */
export function extractReportSubject(
  wizardData: Record<string, unknown>,
  wizardType: string,
  wizardName: string
): SubjectExtractionResult {
  // Get the priority list for this report type
  const subjectFields = SUBJECT_FIELD_PRIORITY[wizardType] || SUBJECT_FIELD_PRIORITY.vendor;
  
  // Try to find the subject from type-specific fields
  let subject: string | null = null;
  for (const field of subjectFields) {
    const value = wizardData[field];
    if (typeof value === 'string' && value.trim().length > 0) {
      subject = value.trim();
      break;
    }
  }
  
  // SPECIAL HANDLING FOR COMPARISON REPORTS: Format entities as "A vs B vs C"
  if (wizardType === 'comparison' && subject) {
    // Check if this is the entities field (comma-separated list)
    const entities = wizardData['entities'];
    if (typeof entities === 'string' && entities.includes(',')) {
      const entityList = entities.split(',').map(e => e.trim()).filter(Boolean);
      if (entityList.length >= 2) {
        subject = entityList.join(' vs ');
        console.log('[extractReportSubject] Formatted comparison entities:', subject);
      }
    }
  }
  
  // Try to find the title from common title fields
  let title: string | null = null;
  for (const field of TITLE_FIELD_PRIORITY) {
    const value = wizardData[field];
    if (typeof value === 'string' && value.trim().length > 0) {
      title = value.trim();
      break;
    }
  }
  
  // If no subject found, check if the title might contain the subject
  // (e.g., "Juniper Networks Assessment" -> extract "Juniper Networks")
  if (!subject && title) {
    subject = extractSubjectFromTitle(title, wizardType);
  }
  
  // If still no subject, fall back to title or wizard name
  if (!subject) {
    subject = title || wizardName;
  }
  
  // If no title, create one from the subject
  if (!title) {
    title = generateTitleFromSubject(subject, wizardType, wizardName);
  }
  
  // Clean up the subject - remove common suffixes that indicate it's a title, not a subject
  subject = cleanSubject(subject);
  
  console.log('[extractReportSubject]', {
    wizardType,
    rawTitle: title,
    extractedSubject: subject,
    finalTitle: title,
  });
  
  return { subject, title };
}

/**
 * Extracts comparison targets from wizard data
 */
export function extractComparisonTargets(wizardData: Record<string, unknown>): string[] {
  const entities = wizardData['entities'];
  if (typeof entities === 'string' && entities.trim().length > 0) {
    return entities.split(',').map(e => e.trim()).filter(Boolean);
  }
  return [];
}

/**
 * Extracts comparison dimensions from wizard data
 */
export function extractComparisonDimensions(wizardData: Record<string, unknown>): string[] {
  const dimensions = wizardData['dimensions'];
  if (typeof dimensions === 'string' && dimensions.trim().length > 0) {
    return dimensions.split(',').map(d => d.trim()).filter(Boolean);
  }
  return [];
}

/**
 * Removes common report title suffixes from the subject
 */
function cleanSubject(subject: string): string {
  const suffixesToRemove = [
    /\s+reports?$/i,
    /\s+assessment$/i,
    /\s+analysis$/i,
    /\s+evaluation$/i,
    /\s+review$/i,
    /\s+study$/i,
    /\s+overview$/i,
    /\s+summary$/i,
  ];
  
  let cleaned = subject;
  for (const suffix of suffixesToRemove) {
    cleaned = cleaned.replace(suffix, '');
  }
  
  return cleaned.trim();
}

/**
 * Attempts to extract a subject from a title
 * e.g., "Juniper Networks Vendor Assessment" -> "Juniper Networks"
 */
function extractSubjectFromTitle(title: string, wizardType: string): string | null {
  const typeKeywords = {
    vendor: ['vendor', 'assessment', 'evaluation', 'analysis', 'report', 'review'],
    technology: ['technology', 'tech', 'analysis', 'evaluation', 'report', 'assessment'],
    practice: ['practice', 'methodology', 'framework', 'assessment', 'report'],
    comparison: ['comparison', 'vs', 'versus', 'compare', 'analysis'],
  };
  
  const keywords = typeKeywords[wizardType as keyof typeof typeKeywords] || typeKeywords.vendor;
  
  // Create a regex to remove common suffixes
  const pattern = new RegExp(`\\s*(${keywords.join('|')})\\s*$`, 'gi');
  let cleaned = title.replace(pattern, '').trim();
  
  // Also remove generic terms
  cleaned = cleaned.replace(/\s+(report|comprehensive|detailed)$/i, '').trim();
  
  if (cleaned.length > 0 && cleaned !== title) {
    return cleaned;
  }
  
  return null;
}

/**
 * Generates a title from a subject if no title was provided
 */
function generateTitleFromSubject(subject: string, wizardType: string, wizardName: string): string {
  const typeLabels: Record<string, string> = {
    vendor: 'Vendor Assessment',
    technology: 'Technology Analysis',
    practice: 'Practice Assessment',
    comparison: 'Comparison Report',
  };
  
  const label = typeLabels[wizardType] || wizardName;
  return `${subject} ${label}`;
}
