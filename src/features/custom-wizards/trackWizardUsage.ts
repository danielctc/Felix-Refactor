import { supabase } from "@/integrations/supabase/client";

/**
 * Track wizard usage by incrementing usage count and updating last used timestamp
 * @param wizardId - UUID of the wizard being used
 */
export async function trackWizardUsage(wizardId: string): Promise<void> {
  try {
    // First get current usage count
    const { data: wizard, error: fetchError } = await supabase
      .from('custom_wizards')
      .select('usage_count')
      .eq('id', wizardId)
      .single();
    
    if (fetchError) {
      console.error('Failed to fetch wizard for usage tracking:', fetchError);
      return;
    }
    
    // Then update with incremented count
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
  } catch (err) {
    console.error('Error tracking wizard usage:', err);
  }
}
