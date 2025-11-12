import { supabase } from "@/integrations/supabase/client";

/**
 * Track wizard usage by incrementing usage count and updating last used timestamp
 * Also tracks per-user usage for recently used wizards
 * @param wizardId - UUID of the wizard being used
 */
export async function trackWizardUsage(wizardId: string): Promise<void> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    
    // Update global wizard usage count
    const { data: wizard, error: fetchError } = await supabase
      .from('custom_wizards')
      .select('usage_count')
      .eq('id', wizardId)
      .single();
    
    if (fetchError) {
      console.error('Failed to fetch wizard for usage tracking:', fetchError);
      return;
    }
    
    const { error } = await supabase
      .from('custom_wizards')
      .update({
        usage_count: (wizard?.usage_count || 0) + 1,
        last_used_at: new Date().toISOString()
      })
      .eq('id', wizardId);
    
    if (error) {
      console.error('Failed to track wizard usage:', error);
    }

    // Track per-user usage for recently used
    if (user) {
      const { error: interactionError } = await supabase
        .from('user_wizard_interactions')
        .upsert({
          user_id: user.id,
          wizard_id: wizardId,
          last_used_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "user_id,wizard_id"
        });

      if (interactionError) {
        console.error('Failed to track user wizard interaction:', interactionError);
      }
    }
  } catch (err) {
    console.error('Error tracking wizard usage:', err);
  }
}
