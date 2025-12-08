/**
 * Practice Report Field Extractor
 * Extracts practice-specific fields from wizard form data
 */

import type { PracticeEnhancementConfig } from './practicePromptEnhancer';
import type { AgileRolloutConfig } from './agileRolloutPromptEnhancer';

/** Common field name mappings for practice reports */
const PRACTICE_FIELD_MAPPINGS = {
  practiceArea: [
    'practiceArea', 'practice_area', 'practice-area',
    'methodology', 'framework', 'approach', 'practice'
  ],
  maturityLevel: [
    'maturityLevel', 'maturity_level', 'maturity-level',
    'currentMaturity', 'current_maturity', 'maturity'
  ],
  organisationSize: [
    'organisationSize', 'organizationSize', 'organisation_size', 
    'organization_size', 'orgSize', 'org_size', 'companySize', 'company_size', 'teamSize', 'team_size'
  ],
  challenges: [
    'challenges', 'primaryChallenges', 'primary_challenges',
    'obstacles', 'painPoints', 'pain_points', 'issues'
  ],
  timeline: [
    'timeline', 'implementationTimeline', 'implementation_timeline',
    'timeframe', 'duration', 'adoptionTimeline', 'adoption_timeline'
  ],
} as const;

/** Agile-specific field mappings */
const AGILE_FIELD_MAPPINGS = {
  projectName: ['projectName', 'project_name', 'project-name', 'name', 'title'],
  objective: ['objective', 'goal', 'goals', 'purpose', 'description'],
  scopeIn: ['scopeIn', 'scope_in', 'inScope', 'in_scope', 'included'],
  scopeOut: ['scopeOut', 'scope_out', 'outScope', 'out_scope', 'excluded'],
  startDate: ['startDate', 'start_date', 'start'],
  endDate: ['endDate', 'end_date', 'end', 'targetDate', 'target_date'],
  teamRoles: ['teamRoles', 'team_roles', 'roles', 'team'],
  priorityFeatures: ['priorityFeatures', 'priority_features', 'features', 'priorities'],
  nonfunctionalRequirements: ['nonfunctionalRequirements', 'nfrs', 'requirements'],
  deploymentModel: ['deploymentModel', 'deployment_model', 'deployment'],
  budgetGbp: ['budgetGbp', 'budget_gbp', 'budget'],
  riskTolerance: ['riskTolerance', 'risk_tolerance', 'risk'],
  seedUrls: ['seedUrls', 'seed_urls', 'urls', 'references'],
} as const;

/**
 * Extract a field value by trying multiple possible field names
 */
function extractField<T>(data: Record<string, unknown>, mappings: readonly string[], defaultValue: T): T {
  for (const key of mappings) {
    if (data[key] !== undefined && data[key] !== null && data[key] !== '') {
      return data[key] as T;
    }
  }
  return defaultValue;
}

/**
 * Extract array field - handles both arrays and comma-separated strings
 */
function extractArrayField(data: Record<string, unknown>, mappings: readonly string[]): string[] {
  for (const key of mappings) {
    const value = data[key];
    if (Array.isArray(value)) {
      return value.filter(v => v);
    }
    if (typeof value === 'string' && value.trim()) {
      return value.split(',').map(s => s.trim()).filter(s => s);
    }
  }
  return [];
}

/**
 * Extract practice enhancement config from wizard form data
 */
export function extractPracticeConfig(
  wizardData: Record<string, unknown>,
  wizardName?: string,
  wizardType?: string
): PracticeEnhancementConfig | null {
  // Only process practice-type wizards
  if (wizardType && wizardType !== 'practice') {
    return null;
  }

  const practiceArea = extractField<string>(
    wizardData, 
    PRACTICE_FIELD_MAPPINGS.practiceArea, 
    wizardName || ''
  );
  
  const maturityLevel = extractField<string>(
    wizardData, 
    PRACTICE_FIELD_MAPPINGS.maturityLevel, 
    'Beginner'
  );
  
  const organisationSize = extractField<string>(
    wizardData, 
    PRACTICE_FIELD_MAPPINGS.organisationSize, 
    'Medium (50-500)'
  );
  
  const challenges = extractArrayField(wizardData, PRACTICE_FIELD_MAPPINGS.challenges);
  
  const timeline = extractField<string>(
    wizardData, 
    PRACTICE_FIELD_MAPPINGS.timeline, 
    '6-12 months'
  );

  // Only return config if we have meaningful data
  if (!practiceArea && !challenges.length) {
    console.log('[extractPracticeConfig] No practice-specific data found');
    return null;
  }

  const config: PracticeEnhancementConfig = {
    practiceArea,
    maturityLevel,
    organisationSize,
    challenges: challenges.length > 0 ? challenges : ['Getting started', 'Team adoption'],
    timeline,
    additionalContext: JSON.stringify(wizardData, null, 2),
  };

  console.log('[extractPracticeConfig] Extracted config:', config);
  return config;
}

/**
 * Check if this is an agile-related practice report
 */
export function isAgileReport(
  wizardData: Record<string, unknown>,
  wizardSlug?: string,
  wizardName?: string
): boolean {
  // Check wizard slug
  if (wizardSlug?.includes('agile') || wizardSlug?.includes('scrum')) {
    return true;
  }
  
  // Check wizard name
  if (wizardName?.toLowerCase().includes('agile') || wizardName?.toLowerCase().includes('scrum')) {
    return true;
  }
  
  // Check practice area field
  const practiceArea = extractField<string>(
    wizardData, 
    PRACTICE_FIELD_MAPPINGS.practiceArea, 
    ''
  ).toLowerCase();
  
  return practiceArea.includes('agile') || practiceArea.includes('scrum');
}

/**
 * Extract agile rollout config from wizard form data
 */
export function extractAgileConfig(
  wizardData: Record<string, unknown>,
  wizardName?: string,
  detailLevel?: string
): AgileRolloutConfig | null {
  const projectName = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.projectName,
    wizardName || 'Agile Transformation'
  );

  const objective = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.objective,
    'Implement agile practices across the organization'
  );

  const scopeIn = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.scopeIn);
  const scopeOut = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.scopeOut);
  const teamRoles = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.teamRoles);
  const priorityFeatures = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.priorityFeatures);
  const nonfunctionalRequirements = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.nonfunctionalRequirements);
  const seedUrls = extractArrayField(wizardData, AGILE_FIELD_MAPPINGS.seedUrls);

  // Date handling
  const today = new Date();
  const defaultEndDate = new Date(today);
  defaultEndDate.setMonth(defaultEndDate.getMonth() + 6);

  const startDate = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.startDate,
    today.toISOString().split('T')[0]
  );

  const endDate = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.endDate,
    defaultEndDate.toISOString().split('T')[0]
  );

  const deploymentModel = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.deploymentModel,
    'Phased rollout'
  );

  const budgetGbp = extractField<number>(
    wizardData,
    AGILE_FIELD_MAPPINGS.budgetGbp,
    50000
  );

  const riskTolerance = extractField<string>(
    wizardData,
    AGILE_FIELD_MAPPINGS.riskTolerance,
    'Medium'
  );

  const config: AgileRolloutConfig = {
    projectName,
    objective,
    scopeIn: scopeIn.length > 0 ? scopeIn : ['Core team training', 'Sprint implementation'],
    scopeOut: scopeOut.length > 0 ? scopeOut : ['Legacy system migration'],
    startDate,
    endDate,
    teamRoles: teamRoles.length > 0 ? teamRoles : ['Scrum Master', 'Product Owner', 'Developers'],
    priorityFeatures: priorityFeatures.length > 0 ? priorityFeatures : ['Sprint planning', 'Daily standups', 'Retrospectives'],
    nonfunctionalRequirements: nonfunctionalRequirements.length > 0 ? nonfunctionalRequirements : ['Team velocity tracking', 'Continuous improvement'],
    deploymentModel,
    budgetGbp,
    riskTolerance,
    seedUrls,
    depthLevel: (detailLevel as 'brief' | 'balanced' | 'comprehensive') || 'balanced',
  };

  console.log('[extractAgileConfig] Extracted config:', config);
  return config;
}
