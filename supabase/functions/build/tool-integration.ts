// Tool calling integration for enriching reports with real-time intelligence

interface ToolResult {
  success: boolean;
  data?: any;
  error?: string;
  toolName: string;
}

export async function enrichReportWithTools(
  subject: string,
  reportType: string,
  contextData: any[],
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<{
  toolResults: ToolResult[];
  enrichedPrompt: string;
  toolCallCount: number;
}> {
  console.log(`🔧 Starting tool enrichment for ${subject} (${reportType})`);
  
  const toolCalls: Promise<ToolResult>[] = [];

  // 1. Perplexity research for market intelligence
  if (reportType === 'technology' || reportType === 'vendor' || reportType === 'comparison') {
    toolCalls.push(
      callTool(
        'research_perplexity',
        {
          query: `Latest ${subject} features, pricing, market position, competitors, and recent developments`,
          model: 'sonar-pro'
        },
        supabaseUrl,
        serviceRoleKey
      )
    );
  }

  // 2. Tavily web search for current news
  toolCalls.push(
    callTool(
      'web_search_tavily',
      {
        query: `${subject} news announcements updates 2024 2025`,
        max_results: 10
      },
      supabaseUrl,
      serviceRoleKey
    )
  );

  // 3. Firecrawl for official documentation (if URLs in context)
  const urls = contextData
    .filter(c => c.source_url)
    .map(c => c.source_url)
    .slice(0, 3);

  if (urls.length > 0) {
    for (const url of urls) {
      toolCalls.push(
        callTool(
          'web_scrape_firecrawl',
          {
            url,
            formats: ['markdown']
          },
          supabaseUrl,
          serviceRoleKey
        )
      );
    }
  }

  // Execute all tool calls in parallel
  const results = await Promise.allSettled(toolCalls);

  const toolResults: ToolResult[] = results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    } else {
      console.error(`Tool call ${index} failed:`, result.reason);
      return {
        success: false,
        error: result.reason?.message || 'Unknown error',
        toolName: 'unknown'
      };
    }
  });

  const successfulResults = toolResults.filter(r => r.success);
  console.log(`✅ Tool enrichment complete: ${successfulResults.length}/${toolResults.length} successful`);
  
  // Log which tools succeeded/failed
  toolResults.forEach(r => {
    if (r.success) {
      console.log(`  ✓ ${r.toolName} - succeeded`);
    } else {
      console.log(`  ✗ ${r.toolName} - failed: ${r.error}`);
    }
  });

  // Build enriched prompt section
  const enrichedPrompt = buildEnrichedPromptSection(toolResults, subject);

  return {
    toolResults,
    enrichedPrompt,
    toolCallCount: toolResults.length
  };
}

async function callTool(
  toolName: string,
  params: any,
  supabaseUrl: string,
  serviceRoleKey: string
): Promise<ToolResult> {
  try {
    console.log(`🔧 Calling tool: ${toolName}`);
    
    const response = await fetch(`${supabaseUrl}/functions/v1/execute-tool`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        toolName,
        params
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Tool ${toolName} failed:`, response.status, errorText);
      return {
        success: false,
        error: `HTTP ${response.status}: ${errorText}`,
        toolName
      };
    }

    const data = await response.json();
    console.log(`✅ Tool ${toolName} succeeded`);
    
    return {
      success: true,
      data,
      toolName
    };
  } catch (error) {
    console.error(`Tool ${toolName} error:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      toolName
    };
  }
}

function buildEnrichedPromptSection(toolResults: ToolResult[], subject: string): string {
  const successfulResults = toolResults.filter(r => r.success);
  
  if (successfulResults.length === 0) {
    return '';
  }

  let prompt = `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  prompt += `🔍 REAL-TIME INTELLIGENCE GATHERED (${successfulResults.length} sources)\n`;
  prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  // Perplexity research - EXTRACT KEY POINTS ONLY
  const perplexityResults = successfulResults.filter(r => r.toolName === 'research_perplexity');
  if (perplexityResults.length > 0) {
    prompt += `**📊 Market Research**:\n`;
    perplexityResults.forEach(r => {
      // Extract only the main answer/summary (not full citations)
      const summary = r.data?.choices?.[0]?.message?.content?.substring(0, 1000) || 
                      JSON.stringify(r.data).substring(0, 1000);
      prompt += `${summary}\n\n`;
    });
  }

  // Tavily web search - TITLES AND SNIPPETS ONLY
  const tavilyResults = successfulResults.filter(r => r.toolName === 'web_search_tavily');
  if (tavilyResults.length > 0) {
    prompt += `**🌐 Recent News**:\n`;
    tavilyResults.forEach(r => {
      // Extract just titles and snippets (not full articles)
      const results = r.data?.results || [];
      results.slice(0, 5).forEach((item: any) => {
        prompt += `- ${item.title}: ${item.snippet?.substring(0, 200)}\n`;
      });
    });
  }

  // Firecrawl scraped docs
  const firecrawlResults = successfulResults.filter(r => r.toolName === 'web_scrape_firecrawl');
  if (firecrawlResults.length > 0) {
    prompt += `**📄 Official Documentation (Firecrawl)**:\n`;
    firecrawlResults.forEach(r => {
      if (r.data?.result?.markdown) {
        prompt += `${r.data.result.markdown.substring(0, 2000)}\n\n`;
      }
    });
  }

  prompt += `⚡ **Instructions**: Use this real-time intelligence to:\n`;
  prompt += `- Enhance report accuracy with current data\n`;
  prompt += `- Include recent pricing and feature updates\n`;
  prompt += `- Reference latest news and developments\n`;
  prompt += `- Cite authoritative sources\n`;
  prompt += `- Provide up-to-date competitive analysis\n\n`;

  return prompt;
}

// Progress tracking helpers
export async function updateReportProgress(
  slug: string,
  progress: {
    stage: 'initializing' | 'research' | 'generation' | 'validation' | 'complete';
    progress: number;
    currentSection?: string;
    sectionsComplete?: number;
    sectionsTotal?: number;
    chartsGenerated?: number;
    chartsTarget?: number;
    estimatedTimeRemaining?: number;
    toolCallsCompleted?: number;
    toolCallsTotal?: number;
  },
  supabaseUrl: string,
  serviceRoleKey: string
) {
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/report_progress`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'apikey': serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify({
        slug,
        ...progress,
        updated_at: new Date().toISOString()
      })
    });

    if (!response.ok) {
      console.error('Failed to update progress:', await response.text());
    }
  } catch (error) {
    console.error('Error updating progress:', error);
  }
}
