/**
 * Content Contamination Detection Utilities
 * 
 * Detects when reports contain content from unrelated products/technologies
 */

// Known products/technologies that commonly contaminate reports
const COMMON_CONTAMINANTS = [
  'IBM Power',
  'IBM i',
  'IBM AS/400',
  'IP Fabric',
  'IPF',
  'Cisco DNA',
  'VMware vSphere',
  'Microsoft Azure',
  'AWS',
  'Google Cloud',
  'Oracle Database',
  'SAP HANA',
  'Salesforce',
  'ServiceNow',
];

export interface ContaminationResult {
  isContaminated: boolean;
  contaminants: string[];
  confidence: 'high' | 'medium' | 'low';
  details: string;
}

/**
 * Detects if content contains references to products not related to the subject
 */
export function detectContentContamination(
  content: string | Record<string, unknown>,
  subject: string
): ContaminationResult {
  const contentStr = typeof content === 'string' 
    ? content 
    : JSON.stringify(content);
  
  const normalizedSubject = subject.toLowerCase();
  const normalizedContent = contentStr.toLowerCase();
  
  const found: string[] = [];
  
  // Check each potential contaminant
  for (const product of COMMON_CONTAMINANTS) {
    const normalizedProduct = product.toLowerCase();
    
    // Skip if the product IS the subject
    if (normalizedSubject.includes(normalizedProduct)) {
      continue;
    }
    
    // Check if product appears in content
    if (normalizedContent.includes(normalizedProduct)) {
      // Look for multiple mentions (higher confidence)
      const regex = new RegExp(normalizedProduct, 'gi');
      const matches = contentStr.match(regex);
      const count = matches ? matches.length : 0;
      
      if (count > 0) {
        found.push(`${product} (${count} mentions)`);
      }
    }
  }
  
  // Determine confidence based on number of contaminants and mentions
  let confidence: 'high' | 'medium' | 'low' = 'low';
  if (found.length >= 3) {
    confidence = 'high';
  } else if (found.length >= 2) {
    confidence = 'medium';
  }
  
  return {
    isContaminated: found.length > 0,
    contaminants: found,
    confidence,
    details: found.length > 0
      ? `Found ${found.length} contaminant(s): ${found.join(', ')}`
      : 'No contamination detected'
  };
}

/**
 * Validates that report type matches the slug prefix
 */
export function validateReportTypeMatchesSlug(
  slug: string,
  reportType: string
): { isValid: boolean; message: string } {
  const slugPrefix = slug.split('-')[0].toLowerCase();
  
  const validPrefixes: Record<string, string[]> = {
    'technology': ['technology', 'tech'],
    'vendor': ['vendor'],
    'practice': ['practice'],
    'comparison': ['comparison', 'compare'],
    'other': ['other']
  };
  
  const allowed = validPrefixes[reportType] || validPrefixes['other'];
  
  if (!allowed.includes(slugPrefix)) {
    return {
      isValid: false,
      message: `Slug prefix "${slugPrefix}" doesn't match report type "${reportType}". Expected: ${allowed.join(' or ')}`
    };
  }
  
  return {
    isValid: true,
    message: 'Slug matches report type'
  };
}

/**
 * Generates isolation instructions to prevent contamination
 */
export function generateIsolationInstructions(subject: string): string {
  return `
CRITICAL CONTENT ISOLATION RULES:

1. Generate content EXCLUSIVELY about: ${subject}
2. DO NOT reference, mention, or include examples from other products/technologies
3. DO NOT reuse content from previous reports
4. Start fresh with dedicated research about ${subject}
5. If you don't have specific information about ${subject}, say so rather than using generic examples

STRICTLY FORBIDDEN CONTENT:
${COMMON_CONTAMINANTS.map(c => `- ${c}`).join('\n')}
- Any other technology or product not explicitly related to ${subject}

VALIDATION: Before completing, verify that:
✓ All content is specifically about ${subject}
✓ No references to unrelated products appear anywhere
✓ Examples and case studies are relevant to ${subject}
✓ Technical details match ${subject}'s actual capabilities
`;
}

/**
 * Checks report health including contamination and type mismatches
 */
export interface ReportHealthCheck {
  reportSlug: string;
  contamination: ContaminationResult | null;
  typeMatch: { isValid: boolean; message: string } | null;
  overallHealth: 'healthy' | 'warning' | 'critical';
  issues: string[];
}

export function checkReportHealth(
  report: {
    slug: string;
    report_type?: string | null;
    content?: Record<string, unknown> | null;
    subject?: string;
  }
): ReportHealthCheck {
  const issues: string[] = [];
  let overallHealth: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // Check contamination
  let contamination: ContaminationResult | null = null;
  if (report.content && report.subject) {
    contamination = detectContentContamination(report.content, report.subject);
    
    if (contamination.isContaminated) {
      issues.push(`Content contamination detected: ${contamination.details}`);
      if (contamination.confidence === 'high') {
        overallHealth = 'critical';
      } else if (overallHealth === 'healthy') {
        overallHealth = 'warning';
      }
    }
  }
  
  // Check type match
  let typeMatch: { isValid: boolean; message: string } | null = null;
  if (report.report_type) {
    typeMatch = validateReportTypeMatchesSlug(report.slug, report.report_type);
    
    if (!typeMatch.isValid) {
      issues.push(`Report type mismatch: ${typeMatch.message}`);
      if (overallHealth === 'healthy') {
        overallHealth = 'warning';
      }
    }
  }
  
  return {
    reportSlug: report.slug,
    contamination,
    typeMatch,
    overallHealth,
    issues
  };
}
