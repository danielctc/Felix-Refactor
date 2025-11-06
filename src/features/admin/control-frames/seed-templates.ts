import { supabase } from "@/integrations/supabase/client";
import { DETAIL_LEVEL_TEMPLATES, AGILE_ROLLOUT_TEMPLATE } from "@/data/control-frame-templates";

/**
 * SEED DETAIL LEVEL TEMPLATES
 * Seeds the detail-level control frame templates into the database
 */
export async function seedDetailLevelTemplates() {
  const results = [];
  
  for (const template of DETAIL_LEVEL_TEMPLATES) {
    const { data, error } = await supabase
      .from("control_frame_templates")
      .insert({
        name: template.name,
        description: template.description,
        content: template.content,
        version: template.version,
        detail_level: template.detail_level,
        is_active: true,
      })
      .select()
      .single();
    
    results.push({ template: template.name, success: !error, error });
  }
  
  return results;
}

/**
 * SEED AGILE ROLLOUT TEMPLATE
 * Seeds the agile delivery plan control frame template into the database
 */
export async function seedAgileRolloutTemplate() {
  const { data, error } = await supabase
    .from("control_frame_templates")
    .insert({
      name: AGILE_ROLLOUT_TEMPLATE.name,
      description: AGILE_ROLLOUT_TEMPLATE.description,
      content: AGILE_ROLLOUT_TEMPLATE.content,
      version: AGILE_ROLLOUT_TEMPLATE.version,
      is_active: true,
    })
    .select()
    .single();
  
  return { template: AGILE_ROLLOUT_TEMPLATE.name, success: !error, error };
}
