// Supabase client available at runtime in Deno
declare const Deno: {
  serve: (handler: (req: Request) => Promise<Response> | Response) => void;
  env: { get(key: string): string | undefined };
};

declare function createClient(url: string, key: string, options?: any): any;

// Simple validation helpers (Zod-like but lightweight for Deno)
interface ValidationError {
  field: string;
  message: string;
}

function validateUUID(value: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

function validateInput(bundleId: unknown, subject: unknown): { valid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  if (typeof bundleId !== 'string' || !bundleId.trim()) {
    errors.push({ field: 'bundleId', message: 'bundleId is required' });
  } else if (!validateUUID(bundleId)) {
    errors.push({ field: 'bundleId', message: 'bundleId must be a valid UUID' });
  }

  if (typeof subject !== 'string' || !subject.trim()) {
    errors.push({ field: 'subject', message: 'subject is required' });
  } else if (subject.length > 512) {
    errors.push({ field: 'subject', message: 'subject must be less than 512 characters' });
  }

  return { valid: errors.length === 0, errors };
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ========== AUTHENTICATION CHECK ==========
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.warn('⚠️ enrich-context called without Authorization header');
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Verify user authentication
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      console.warn('⚠️ enrich-context authentication failed:', userError?.message);
      return new Response(
        JSON.stringify({ error: 'Unauthorized - invalid or expired token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`✅ Authenticated user: ${user.id}`);

    // ========== INPUT VALIDATION ==========
    const body = await req.json() as any;
    const validation = validateInput(body?.bundleId, body?.subject);
    
    if (!validation.valid) {
      console.warn('⚠️ Invalid input:', validation.errors);
      return new Response(
        JSON.stringify({ 
          error: 'Invalid input', 
          details: validation.errors 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { bundleId, subject } = body as { bundleId: string; subject: string };

    // ========== AUTHORIZATION CHECK ==========
    // Verify the user owns or has access to this bundle
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    const { data: bundle, error: bundleError } = await supabase
      .from('report_context_bundle')
      .select('id, created_by, tenant_id')
      .eq('id', bundleId)
      .single();

    if (bundleError || !bundle) {
      console.warn(`⚠️ Bundle not found: ${bundleId}`);
      return new Response(
        JSON.stringify({ error: 'Context bundle not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user has access (owns it or same tenant)
    const hasAccess = bundle.created_by === user.id || 
                      (bundle.tenant_id && user.user_metadata?.tenant_id === bundle.tenant_id);
    
    if (!hasAccess) {
      console.warn(`⚠️ User ${user.id} denied access to bundle ${bundleId}`);
      return new Response(
        JSON.stringify({ error: 'Access denied to this context bundle' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`🔍 Enriching context bundle ${bundleId} for subject: ${subject}`);

    // PHASE 3: INTELLIGENT CONTEXT ENRICHMENT via existing tools
    // Parallel enrichment calls using Perplexity, Tavily, and Firecrawl
    const enrichmentResults = await Promise.allSettled([
      // 1. Perplexity: Market intelligence & competitive landscape
      fetch(`${SUPABASE_URL}/functions/v1/execute-tool`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          toolName: 'research_perplexity',
          params: {
            query: `Latest ${subject} features, pricing, market position, competitive landscape, technology stack`,
            model: 'sonar-pro'
          }
        })
      }).then(r => r.json()),

      // 2. Tavily: Recent news, announcements, updates
      fetch(`${SUPABASE_URL}/functions/v1/execute-tool`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          toolName: 'web_search_tavily',
          params: {
            query: `${subject} news announcements updates 2024 2025`,
            max_results: 15
          }
        })
      }).then(r => r.json()),

      // 3. Social Intelligence: Community sentiment via Perplexity
      fetchSocialIntelligence(subject, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, supabase),

      // 4. Community Activity: GitHub, npm, adoption metrics via Perplexity
      fetchCommunityActivity(subject, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, supabase),
    ]);

    const enrichedData = {
      perplexity_research: enrichmentResults[0].status === 'fulfilled' ? enrichmentResults[0].value : null,
      web_search: enrichmentResults[1].status === 'fulfilled' ? enrichmentResults[1].value : null,
      social_intelligence: enrichmentResults[2].status === 'fulfilled' ? enrichmentResults[2].value : null,
      community_activity: enrichmentResults[3].status === 'fulfilled' ? enrichmentResults[3].value : null,
      enriched_at: new Date().toISOString()
    };

    // Store enriched data
    const { error: updateError } = await supabase
      .from('report_context_bundle')
      .update({
        enriched_data: enrichedData,
        updated_at: new Date().toISOString()
      })
      .eq('id', bundleId);

    if (updateError) {
      console.error('Error updating context bundle:', updateError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        enrichedData,
        bundleId 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in enrich-context:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

// Fetch social intelligence using Perplexity (Reddit, Twitter, forums)
async function fetchSocialIntelligence(
  subject: string, 
  supabaseUrl: string, 
  serviceRoleKey: string,
  supabase: any
) {
  try {
    console.log(`📱 Gathering social intelligence for: ${subject}`);
    
    const response = await fetch(`${supabaseUrl}/functions/v1/execute-tool`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        toolName: 'research_perplexity',
        params: {
          query: `What are developers and users saying about ${subject} on Reddit, Twitter, and forums? Include sentiment analysis, common praise, complaints, and community discussions. Recent 2024-2025 opinions.`,
          model: 'sonar-pro'
        }
      })
    });

    if (!response.ok) {
      console.error('Social intelligence fetch failed:', response.status);
      return null;
    }

    const data = await response.json();
    console.log(`✅ Social intelligence gathered for ${subject}`);
    
    // Extract sentiment from Perplexity response and store in DB
    const sentimentData = extractSentimentFromResponse(data, subject);
    if (sentimentData.length > 0) {
      await supabase.from('social_sentiment').insert(sentimentData);
    }

    return data;
  } catch (error) {
    console.error('Error fetching social intelligence:', error);
    return null;
  }
}

// Fetch community activity using Perplexity (GitHub, npm, adoption)
async function fetchCommunityActivity(
  subject: string,
  supabaseUrl: string,
  serviceRoleKey: string,
  supabase: any
) {
  try {
    console.log(`📊 Gathering community activity for: ${subject}`);
    
    const response = await fetch(`${supabaseUrl}/functions/v1/execute-tool`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        toolName: 'research_perplexity',
        params: {
          query: `${subject} GitHub statistics: stars, forks, contributors, open issues, recent commits, npm downloads, package popularity, adoption trends. Provide specific numbers and recent activity 2024-2025.`,
          model: 'sonar-pro'
        }
      })
    });

    if (!response.ok) {
      console.error('Community activity fetch failed:', response.status);
      return null;
    }

    const data = await response.json();
    console.log(`✅ Community activity gathered for ${subject}`);
    
    // Extract activity metrics and store in DB
    const activityData = extractCommunityMetrics(data, subject);
    if (activityData) {
      await supabase.from('community_activity').upsert(activityData, {
        onConflict: 'subject,platform'
      });
    }

    return data;
  } catch (error) {
    console.error('Error fetching community activity:', error);
    return null;
  }
}

// Extract sentiment data from Perplexity response
function extractSentimentFromResponse(response: any, subject: string): any[] {
  const sentimentRecords: any[] = [];
  
  // Parse Perplexity response for sentiment indicators
  const content = JSON.stringify(response).toLowerCase();
  
  // Simple sentiment extraction based on keywords
  const sentiments = [
    { keywords: ['love', 'great', 'excellent', 'amazing', 'best'], sentiment: 'positive' },
    { keywords: ['hate', 'terrible', 'awful', 'worst', 'broken'], sentiment: 'negative' },
    { keywords: ['okay', 'decent', 'average', 'mixed'], sentiment: 'neutral' }
  ];

  sentiments.forEach(({ keywords, sentiment }) => {
    keywords.forEach(keyword => {
      if (content.includes(keyword)) {
        sentimentRecords.push({
          subject,
          source: 'perplexity_analysis',
          sentiment,
          excerpt: `Community discussion mentions: ${keyword}`,
          posted_at: new Date().toISOString()
        });
      }
    });
  });

  return sentimentRecords.slice(0, 10); // Limit to 10 records
}

// Extract community metrics from Perplexity response
function extractCommunityMetrics(response: any, subject: string): any {
  const content = JSON.stringify(response).toLowerCase();
  
  // Extract numbers from response
  const starMatch = content.match(/(\d+(?:,\d+)?)\s*stars?/i);
  const forkMatch = content.match(/(\d+(?:,\d+)?)\s*forks?/i);
  const issuesMatch = content.match(/(\d+(?:,\d+)?)\s*(?:open\s*)?issues?/i);
  const downloadMatch = content.match(/(\d+(?:,\d+)?(?:k|m)?)\s*downloads?/i);
  
  return {
    subject,
    platform: 'github',
    stars: starMatch ? parseInt(starMatch[1].replace(/,/g, '')) : null,
    forks: forkMatch ? parseInt(forkMatch[1].replace(/,/g, '')) : null,
    open_issues: issuesMatch ? parseInt(issuesMatch[1].replace(/,/g, '')) : null,
    downloads: downloadMatch ? parseDownloadCount(downloadMatch[1]) : null,
    last_commit_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
}

function parseDownloadCount(value: string): number {
  const num = parseFloat(value);
  if (value.includes('k')) return Math.floor(num * 1000);
  if (value.includes('m')) return Math.floor(num * 1000000);
  return Math.floor(num);
}
