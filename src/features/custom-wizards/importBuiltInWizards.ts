import { supabase } from "@/integrations/supabase/client";
import { builtInWizards } from "./builtInWizards";
import { toast } from "sonner";

export async function importBuiltInWizards() {
  try {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      toast.error("You must be logged in to import wizards");
      return { success: false, count: 0 };
    }

    // Check which wizards already exist
    const { data: existingWizards } = await supabase
      .from("custom_wizards")
      .select("slug")
      .in("slug", builtInWizards.map(w => w.slug));

    const existingSlugs = new Set(existingWizards?.map(w => w.slug) || []);
    
    // Filter out wizards that already exist
    const wizardsToImport = builtInWizards.filter(
      w => !existingSlugs.has(w.slug)
    );

    if (wizardsToImport.length === 0) {
      toast.info("All built-in wizards are already imported");
      return { success: true, count: 0 };
    }

    // Import/update wizards using upsert to handle both new and existing wizards
    const wizardsWithCreator = wizardsToImport.map(wizard => ({
      ...wizard,
      created_by: userData.user.id,
    }));

    const { data, error } = await supabase
      .from("custom_wizards")
      .upsert(wizardsWithCreator, { 
        onConflict: 'slug',
        ignoreDuplicates: false 
      })
      .select();

    if (error) {
      console.error("Import error:", error);
      toast.error(`Failed to import wizards: ${error.message}`);
      return { success: false, count: 0 };
    }

    toast.success(`Successfully imported ${data.length} built-in wizard${data.length > 1 ? 's' : ''}`);
    return { success: true, count: data.length };
  } catch (error) {
    console.error("Import error:", error);
    toast.error("Failed to import built-in wizards");
    return { success: false, count: 0 };
  }
}

export async function checkBuiltInWizardsStatus() {
  const { data: existingWizards } = await supabase
    .from("custom_wizards")
    .select("slug")
    .in("slug", builtInWizards.map(w => w.slug));

  const existingSlugs = new Set(existingWizards?.map(w => w.slug) || []);
  const missingCount = builtInWizards.length - existingSlugs.size;
  
  return {
    total: builtInWizards.length,
    imported: existingSlugs.size,
    missing: missingCount,
    allImported: missingCount === 0
  };
}
