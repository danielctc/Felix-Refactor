import { parallelPost } from "../_shared/parallel.ts";

async function buildSupabaseForRequest(req: Request) {
  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = await buildSupabaseForRequest(req);
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (!user || authError) {
      return new Response(JSON.stringify({ error: "Unauthorised" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json() as any;
    const { query, category, max_results = 10, domains, date_from, date_to } = body;

    if (!query) {
      return new Response(JSON.stringify({ error: "Missing query" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create search query record
    const { data: queryRow, error: insertError } = await supabase
      .from("search_queries")
      .insert({
        user_id: user.id,
        query,
        category: category || null,
        filters: { domains, date_from, date_to },
      })
      .select("id")
      .single();

    if (insertError || !queryRow) {
      console.error("[parallel-search] insert error", insertError);
      return new Response(JSON.stringify({ error: "Failed to create search query" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build search request
    const searchRequest: any = {
      objective: query,
      max_results: max_results,
      excerpts: {
        max_characters: 1000,
        highlights: true,
      },
    };

    if (domains && domains.length > 0) {
      searchRequest.filter = {
        domains: { include: domains },
      };
    }

    // Call Parallel Search API
    const searchResponse = await parallelPost(
      "/v1beta/search",
      searchRequest,
      { betaVersion: "search-extract-2025-10-10" }
    ) as any;

    const results = searchResponse?.results || [];

    // Store results
    const resultsToInsert = results.map((result: any) => ({
      query_id: queryRow.id,
      title: result.title || "",
      excerpt: result.excerpt || "",
      url: result.url,
      published_at: result.published_at || null,
      relevance_score: result.score || null,
      content: result.content || "",
    }));

    if (resultsToInsert.length > 0) {
      await supabase.from("search_results").insert(resultsToInsert);
    }

    // Update query with result count
    await supabase
      .from("search_queries")
      .update({ results_count: results.length })
      .eq("id", queryRow.id);

    return new Response(
      JSON.stringify({
        queryId: queryRow.id,
        results: results,
        total: results.length,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("[parallel-search] error", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
