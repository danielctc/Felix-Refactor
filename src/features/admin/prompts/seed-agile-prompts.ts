import { supabase } from "@/integrations/supabase/client";
import { buildAgileRolloutSystemPrompt, buildAgileUserPrompt, type AgileRolloutConfig } from "@/features/report-wizard/agileRolloutPromptEnhancer";

// Helper to generate SHA-256 hash
async function generateSHA256(content: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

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
    startDate: "{{START_DATE}}",
    endDate: "{{END_DATE}}",
    teamRoles: ["PM", "DevOps", "Security"],
    priorityFeatures: ["{{PRIORITY_FEATURES}}"],
    nonfunctionalRequirements: ["{{NFR}}"],
    deploymentModel: "cloud",
    budgetGbp: 100000,
    riskTolerance: "medium",
    seedUrls: [],
    depthLevel: "balanced"
  };

  // SYSTEM PROMPT - Brief
  const briefContent = buildAgileRolloutSystemPrompt({ depthLevel: "brief", locale: "en-GB" });
  const briefSha = await generateSHA256(briefContent);
  
  // @ts-ignore - New columns not yet in generated types
  const { data: briefSystem, error: briefSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_brief",
      practice_area: "agile",
      is_template: true,
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      sha256: briefSha,
      content: briefContent,
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Brief)", success: !briefSystemError, error: briefSystemError });

  // SYSTEM PROMPT - Balanced
  const balancedContent = buildAgileRolloutSystemPrompt({ depthLevel: "balanced", locale: "en-GB" });
  const balancedSha = await generateSHA256(balancedContent);
  
  // @ts-ignore - New columns not yet in generated types
  const { data: balancedSystem, error: balancedSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_balanced",
      practice_area: "agile",
      is_template: true,
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      sha256: balancedSha,
      content: balancedContent,
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Balanced)", success: !balancedSystemError, error: balancedSystemError });

  // SYSTEM PROMPT - Comprehensive
  const comprehensiveContent = buildAgileRolloutSystemPrompt({ depthLevel: "comprehensive", locale: "en-GB" });
  const comprehensiveSha = await generateSHA256(comprehensiveContent);
  
  // @ts-ignore - New columns not yet in generated types
  const { data: comprehensiveSystem, error: comprehensiveSystemError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_system_comprehensive",
      practice_area: "agile",
      is_template: true,
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      sha256: comprehensiveSha,
      content: comprehensiveContent,
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile System (Comprehensive)", success: !comprehensiveSystemError, error: comprehensiveSystemError });

  // USER PROMPT TEMPLATE
  const userContent = buildAgileUserPrompt(sampleConfig);
  const userSha = await generateSHA256(userContent);
  
  // @ts-ignore - New columns not yet in generated types
  const { data: userPrompt, error: userPromptError } = await supabase
    .from("prompt")
    .insert({
      prompt_key: "agile_rollout_user_template",
      practice_area: "agile",
      is_template: true,
      type: "practice_agile_rollout",
      scope: "global",
      version: "1.0",
      sha256: userSha,
      content: userContent,
      is_active: false,
    })
    .select()
    .single();

  results.push({ name: "Agile User Template", success: !userPromptError, error: userPromptError });

  return results;
}
