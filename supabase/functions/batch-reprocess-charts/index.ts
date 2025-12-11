import { createClient } from "@supabase/supabase-js";

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Authentication check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('No authorization header provided');
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const isServiceRole = token === serviceRoleKey;

    if (!isServiceRole) {
      // Validate user JWT
      const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
      const { data: { user }, error: authError } = await supabaseAuth.auth.getUser(token);
      
      if (authError || !user) {
        console.error('Invalid token:', authError?.message);
        return new Response(JSON.stringify({ error: 'Invalid token' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Check admin role
      const supabaseService = createClient(supabaseUrl, serviceRoleKey);
      const { data: roles } = await supabaseService
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['admin', 'superadmin']);

      if (!roles?.length) {
        console.error('Admin access required for user:', user.id);
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      console.log(`Authenticated admin user: ${user.id}`);
    } else {
      console.log('Service role authentication');
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Get all completed premium research reports
    const { data: reports, error: fetchError } = await supabase
      .from("research_reports")
      .select("id, title, status")
      .eq("status", "completed")
      .order("created_at", { ascending: false });

    if (fetchError) {
      throw new Error(`Failed to fetch reports: ${fetchError.message}`);
    }

    console.log(`📋 Found ${reports?.length || 0} completed reports to reprocess`);

    const results: { id: string; title: string; success: boolean; error?: string }[] = [];

    // Process each report (with rate limiting)
    for (const report of reports || []) {
      try {
        console.log(`🔄 Reprocessing: ${report.title}`);
        
        const response = await fetch(`${supabaseUrl}/functions/v1/process-report-charts`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reportId: report.id }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          results.push({ id: report.id, title: report.title, success: false, error: errorText });
          console.error(`❌ Failed: ${report.title} - ${errorText}`);
        } else {
          results.push({ id: report.id, title: report.title, success: true });
          console.log(`✅ Success: ${report.title}`);
        }

        // Rate limit: wait 2 seconds between calls to avoid overwhelming Perplexity API
        // Rate limit: wait 2 seconds between calls
        await delay(2000);
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        results.push({ id: report.id, title: report.title, success: false, error: errorMsg });
        console.error(`❌ Error: ${report.title} - ${errorMsg}`);
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failCount = results.filter(r => !r.success).length;

    console.log(`📊 Batch complete: ${successCount} success, ${failCount} failed`);

    return new Response(JSON.stringify({ 
      success: true,
      totalProcessed: results.length,
      successCount,
      failCount,
      results
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Batch reprocess error:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
