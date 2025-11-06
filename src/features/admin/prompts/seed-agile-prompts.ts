import { supabase } from "@/integrations/supabase/client";
import { buildAgileRolloutSystemPrompt, buildAgileUserPrompt, type AgileRolloutConfig } from "@/features/report-wizard/agileRolloutPromptEnhancer";

/**
 * SEED AGILE ROLLOUT PROMPTS
 * Seeds the agile delivery planning prompts into the database
 * for visibility and management in the Master Prompts UI
 */
export async function seedAgileRolloutPrompts() {
  const results = [];

  // Sample configuration for prompt generation (with all required fields)
  const sampleConfig: AgileRolloutConfig = {
    projectName: "{{PROJECT_NAME}}",
    objective: "{{PRIMARY_OBJECTIVE}}",
    scopeIn: ["{{SCOPE_DESCRIPTION}}"],
    scopeOut: ["Out of scope items"],
    targetUsers: ["{{TARGET_USERS}}"],
    estimatedTimelineWeeks: 12,
    startDate: "{{START_DATE}}",
    endDate: "{{END_DATE}}",
    teamRoles: ["PM", "DevOps", "Security"],
    budgetRange: "{{BUDGET_CONSTRAINTS}}",
    riskTolerance: "medium" as const,
    complianceRequirements: ["{{COMPLIANCE_REQUIREMENTS}}"],
    keyStakeholders: ["{{KEY_STAKEHOLDERS}}"],
    successCriteria: ["{{SUCCESS_CRITERIA}}"],
    priorityFeatures: ["{{PRIORITY_FEATURES}}"],
    nonfunctionalRequirements: ["{{NFR}}"],
    deploymentModel: "cloud",
    integrationPoints: ["{{INTEGRATIONS}}"],
    supportModel: "24x7",
  };

  // SYSTEM PROMPT - Brief
  // @ts-ignore - New columns not yet in generated types
  const { data: briefSystem, error: briefSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_brief",
      short_title: "🚀 Agile Rollout - System Prompt (Brief)",
      practice_area: "agile",
      is_template: true,
      role: "system",
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      version_note: "Brief depth - quick delivery plan with 2 sprints",
      content: buildAgileRolloutSystemPrompt({ depthLevel: "brief", locale: "en-GB" }),
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Brief)", success: !briefSystemError, error: briefSystemError });

  // SYSTEM PROMPT - Balanced
  // @ts-ignore - New columns not yet in generated types
  const { data: balancedSystem, error: balancedSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_balanced",
      short_title: "🚀 Agile Rollout - System Prompt (Balanced)",
      practice_area: "agile",
      is_template: true,
      role: "system",
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      version_note: "Balanced depth - comprehensive plan with 6 sprints",
      content: buildAgileRolloutSystemPrompt({ depthLevel: "balanced", locale: "en-GB" }),
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Balanced)", success: !balancedSystemError, error: balancedSystemError });

  // SYSTEM PROMPT - Comprehensive
  // @ts-ignore - New columns not yet in generated types
  const { data: comprehensiveSystem, error: comprehensiveSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_comprehensive",
      short_title: "🚀 Agile Rollout - System Prompt (Comprehensive)",
      practice_area: "agile",
      is_template: true,
      role: "system",
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      version_note: "Comprehensive depth - detailed plan with 12 sprints",
      content: buildAgileRolloutSystemPrompt({ depthLevel: "comprehensive", locale: "en-GB" }),
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Comprehensive)", success: !comprehensiveSystemError, error: comprehensiveSystemError });

  // USER PROMPT TEMPLATE
  // @ts-ignore - New columns not yet in generated types
  const { data: userPrompt, error: userPromptError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_user_template",
      short_title: "🚀 Agile Rollout - User Prompt Template",
      practice_area: "agile",
      is_template: true,
      role: "user",
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      version_note: "User-facing prompt template with variable placeholders",
      content: buildAgileUserPrompt(sampleConfig),
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile User Template", success: !userPromptError, error: userPromptError });

  return results;
}
