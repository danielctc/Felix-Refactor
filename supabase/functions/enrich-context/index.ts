import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    
    const { bundleId, subject } = await req.json();
    
    if (!bundleId || !subject) {
      return new Response(
        JSON.stringify({ error: 'bundleId and subject are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Enriching context bundle ${bundleId} for subject: ${subject}`);

    // Parallel enrichment calls
    const enrichmentResults = await Promise.allSettled([
      // 1. Perplexity research
      fetch(`${SUPABASE_URL}/functions/v1/execute-tool`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          toolName: 'research_perplexity',
          params: {
            query: `Latest ${subject} features, pricing, market position, competitive landscape`,
            model: 'sonar-pro'
          }
        })
      }).then(r => r.json()),

      // 2. Tavily web search for news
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

      // 3. GitHub stats (if applicable)
      fetchGitHubStats(subject),

      // 4. Reddit sentiment
      fetchRedditSentiment(subject, supabase),
    ]);

    const enrichedData = {
      perplexity_research: enrichmentResults[0].status === 'fulfilled' ? enrichmentResults[0].value : null,
      web_search: enrichmentResults[1].status === 'fulfilled' ? enrichmentResults[1].value : null,
      github_stats: enrichmentResults[2].status === 'fulfilled' ? enrichmentResults[2].value : null,
      reddit_sentiment: enrichmentResults[3].status === 'fulfilled' ? enrichmentResults[3].value : null,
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
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function fetchGitHubStats(subject: string) {
  const GITHUB_TOKEN = Deno.env.get('GITHUB_TOKEN');
  
  if (!GITHUB_TOKEN) {
    console.log('GitHub token not configured, skipping GitHub stats');
    return null;
  }

  try {
    const response = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(subject)}+in:name,description&sort=stars&order=desc&per_page=5`,
      { 
        headers: { 
          'Authorization': `Bearer ${GITHUB_TOKEN}`,
          'Accept': 'application/vnd.github.v3+json'
        } 
      }
    );

    if (!response.ok) {
      console.error('GitHub API error:', response.status);
      return null;
    }

    const data = await response.json();
    
    return {
      totalRepos: data.total_count,
      topRepos: data.items.slice(0, 5).map((repo: any) => ({
        name: repo.name,
        fullName: repo.full_name,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        openIssues: repo.open_issues_count,
        url: repo.html_url,
        description: repo.description,
        language: repo.language,
        lastCommit: repo.pushed_at
      }))
    };
  } catch (error) {
    console.error('Error fetching GitHub stats:', error);
    return null;
  }
}

async function fetchRedditSentiment(subject: string, supabase: any) {
  try {
    const response = await fetch(
      `https://www.reddit.com/search.json?q=${encodeURIComponent(subject)}&sort=relevance&limit=50`
    );

    if (!response.ok) {
      console.error('Reddit API error:', response.status);
      return null;
    }

    const data = await response.json();
    
    const posts = data.data.children.map((post: any) => ({
      title: post.data.title,
      upvotes: post.data.ups,
      comments: post.data.num_comments,
      url: `https://reddit.com${post.data.permalink}`,
      excerpt: post.data.selftext?.slice(0, 300),
      author: post.data.author,
      subreddit: post.data.subreddit,
      created: new Date(post.data.created_utc * 1000).toISOString(),
      sentiment: analyzeSentiment(post.data.title + ' ' + (post.data.selftext || ''))
    }));

    // Store sentiment data
    const sentimentRecords = posts.map((post: any) => ({
      subject,
      source: 'reddit',
      sentiment: post.sentiment,
      upvotes: post.upvotes,
      comment_count: post.comments,
      post_url: post.url,
      excerpt: post.excerpt,
      author: post.author,
      posted_at: post.created
    }));

    await supabase.from('social_sentiment').insert(sentimentRecords);

    return {
      totalPosts: posts.length,
      avgUpvotes: posts.reduce((sum: number, p: any) => sum + p.upvotes, 0) / posts.length,
      avgComments: posts.reduce((sum: number, p: any) => sum + p.comments, 0) / posts.length,
      sentiment: {
        positive: posts.filter((p: any) => p.sentiment === 'positive').length,
        neutral: posts.filter((p: any) => p.sentiment === 'neutral').length,
        negative: posts.filter((p: any) => p.sentiment === 'negative').length
      },
      topPosts: posts.slice(0, 10)
    };
  } catch (error) {
    console.error('Error fetching Reddit sentiment:', error);
    return null;
  }
}

function analyzeSentiment(text: string): 'positive' | 'neutral' | 'negative' {
  const lowerText = text.toLowerCase();
  
  const positiveWords = ['great', 'excellent', 'amazing', 'love', 'awesome', 'best', 'fantastic', 'perfect', 'good', 'recommend'];
  const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'poor', 'disappointing', 'broken', 'issues', 'problems'];
  
  const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
  const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;
  
  if (positiveCount > negativeCount + 1) return 'positive';
  if (negativeCount > positiveCount + 1) return 'negative';
  return 'neutral';
}
