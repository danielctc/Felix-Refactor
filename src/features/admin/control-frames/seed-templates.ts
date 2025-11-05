import { supabase } from "@/integrations/supabase/client";
import { DETAIL_LEVEL_TEMPLATES } from "@/data/control-frame-templates";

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
        rube_required: template.rube_required,
        enable_rube_fallback: template.enable_rube_fallback,
        max_rube_insights: template.max_rube_insights,
        is_active: true,
      })
      .select()
      .single();
    
    results.push({ template: template.name, success: !error, error });
  }
  
  return results;
}
