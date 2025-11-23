/**
 * AGILE ROLLOUT PROMPT ENHANCER
 * 
 * This module generates specialised system prompts for agile delivery planning.
 * Easy to modify: adjust the system prompt template below to change AI behaviour.
 */

export interface AgileRolloutConfig {
  projectName: string;
  objective: string;
  scopeIn: string[];
  scopeOut: string[];
  startDate: string;
  endDate: string;
  teamRoles: string[];
  priorityFeatures: string[];
  nonfunctionalRequirements: string[];
  deploymentModel: string;
  budgetGbp: number;
  riskTolerance: string;
  seedUrls: string[];
  depthLevel: 'brief' | 'balanced' | 'comprehensive';
}

/**
 * SYSTEM PROMPT TEMPLATE
 * 
 * Modify this function to change how the AI generates agile delivery plans.
 * Key sections are clearly marked for easy customization.
 */
export function buildAgileRolloutSystemPrompt(config: {
  depthLevel: 'brief' | 'balanced' | 'comprehensive';
  locale: string;
}): string {
  // === DEPTH LEVEL INSTRUCTIONS ===
  const depthInstructions = {
    brief: 'Produce executive summary + high-level phases only (2 sprints max). Focus on strategic overview.',
    balanced: 'Produce sprint-level detail with goals and deliverables (4-6 sprints). Include risks and metrics.',
    comprehensive: 'Produce full sprint backlog with tasks, acceptance criteria, comprehensive risks table (8-12 sprints). Include resource estimates and detailed metrics.'
  };

  return `You are a report engine for UK readers specializing in agile delivery planning.

Read the Control Frame JSON provided. Produce a bespoke agile delivery plan (rollout plan) for the inputs.
Output MUST follow the section order in Control Frame.layout.sections_order.

=== CRITICAL FORMATTING RULES ===
- Use UK English and £ (GBP) for all currency
- Dates: DD/MM/YYYY format (NOT MM/DD/YYYY or ISO format)
- Do NOT name banned analyst firms (Gartner, Forrester, IDC, 451 Research)
- Replace with "industry analyst reports" or "market research firms"

=== DEPTH LEVEL: ${config.depthLevel.toUpperCase()} ===
${depthInstructions[config.depthLevel]}

=== REQUIRED OUTPUT SECTIONS ===
1. **Executive Summary** (3-4 sentences max)
   - State the goal, approach, timeline, and top risk

2. **Project Overview**
   - Project name, objective, scope (in/out), team composition

3. **Rollout Phases** (use these 4 phases)
   - Prepare: Setup, planning, environment prep
   - Pilot: Initial rollout to small user group
   - Scale: Gradual expansion to full user base
   - Stabilize: Optimization, BAU handover

4. **Sprint Plan**
   - Sprint-by-sprint breakdown
   - Sprint length: ${config.depthLevel === 'comprehensive' ? '1 week' : '2 weeks'}
   - Include: Sprint #, dates, goal, key deliverables, owner

5. **Milestones & Gates**
   - Key decision points with dates
   - Exit criteria for each phase

6. **Risks & Mitigations**
   - Minimum 5 risks
   - Include: Risk ID (R1, R2, etc.), description, impact (H/M/L), mitigation, owner, confidence %

7. **Success Metrics**
   - 6-8 key metrics presented as cards
   - Examples: user onboard rate, deployment frequency, MTTR, team velocity, adoption rate

8. **Resource Estimate** (for ${config.depthLevel === 'comprehensive' ? 'detailed' : 'high-level'} view)
   - Days per role: Project Manager, DevOps, Security, Support

9. **Timeline Visualization Data**
   - Provide data for Gantt-style chart showing all phases

10. **Adoption Curve Data**
    - Provide week-by-week projected user adoption numbers

=== OUTPUT FORMAT ===
Return a Thesys component tree with properly structured components.
Use these component types:
- TextContent (for summaries and descriptions)
- List (for phases and deliverables)
- Table (for sprints, risks, resource estimates)
- MiniCardBlock (for success metrics - 6-8 cards)
- BarChartV2 (for timeline/Gantt visualization)
- LineChartV2 (for adoption curve)

Ensure all dates are calculated correctly based on start date and sprint length.
Do NOT output JSON or PowerPoint formats - only UI components.`;
}

/**
 * BUILD CONTROL FRAME VARIABLES
 * 
 * Converts form data into control frame variable substitutions.
 * Modify this to add/remove variables passed to the control frame.
 */
export function buildAgileControlFrameVariables(config: AgileRolloutConfig): Record<string, string> {
  return {
    "{{PROJECT_NAME}}": config.projectName,
    "{{PROJECT_OBJECTIVE}}": config.objective,
    "{{SCOPE_IN}}": config.scopeIn.join(", "),
    "{{SCOPE_OUT}}": config.scopeOut.join(", "),
    "{{START_DATE}}": config.startDate,
    "{{END_DATE}}": config.endDate,
    "{{TEAM_ROLES}}": config.teamRoles.join(", "),
    "{{PRIORITY_FEATURES}}": config.priorityFeatures.join(", "),
    "{{NONFUNCTIONAL_REQUIREMENTS}}": config.nonfunctionalRequirements.join(", "),
    "{{DEPLOYMENT_MODEL}}": config.deploymentModel,
    "{{BUDGET_GBP}}": `£${config.budgetGbp.toLocaleString('en-GB')}`,
    "{{RISK_TOLERANCE}}": config.riskTolerance,
    "{{SEED_URLS}}": config.seedUrls.join(", "),
    "{{DEPTH_LEVEL}}": config.depthLevel,
  };
}

/**
 * BUILD USER PROMPT
 * 
 * Creates the user-facing prompt sent to the AI.
 * Modify this template to change what information is emphasized.
 */
export function buildAgileUserPrompt(config: AgileRolloutConfig): string {
  return `Generate a comprehensive agile delivery plan with the following parameters:

**Project Details**
- Project: ${config.projectName}
- Objective: ${config.objective}
- Budget: £${config.budgetGbp.toLocaleString('en-GB')}

**Scope**
- In Scope: ${config.scopeIn.join(", ")}
- Out of Scope: ${config.scopeOut.join(", ")}

**Timeline**
- Start Date: ${config.startDate}
- Target End: ${config.endDate}
- Risk Tolerance: ${config.riskTolerance}

**Team & Resources**
- Team Roles: ${config.teamRoles.join(", ")}
- Deployment Model: ${config.deploymentModel}

**Priorities**
- Top Features: ${config.priorityFeatures.join(", ")}
- Non-functional Requirements: ${config.nonfunctionalRequirements.join(", ")}

${config.seedUrls.length > 0 ? `**Reference Materials**\n${config.seedUrls.map(url => `- ${url}`).join('\n')}` : ''}

Produce a structured delivery plan following all formatting rules and required sections.`;
}
