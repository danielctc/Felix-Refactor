// @ts-nocheck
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
  
  // Use Perplexity as sole intelligence source
  console.log(`🎯 Using Perplexity as sole intelligence source`);
  
  const result = await callTool(
    'research_perplexity',
    {
      query: `Comprehensive analysis of ${subject}: features, pricing, market position, competitors, recent developments, and current news`,
      model: 'sonar-pro'
    },
    supabaseUrl,
    serviceRoleKey
  );

  const toolResults: ToolResult[] = [result];

  // For technology reports, also call adoption analysis
  let adoptionData: any = null;
  if (reportType === 'technology') {
    console.log(`📊 Technology report detected - analyzing adoption stage`);
    const adoptionResult = await callTool(
      'analyze_adoption_stage',
      {
        technology: subject,
        industry: contextData[0]?.industry || '',
        context: contextData[0]?.context || ''
      },
      supabaseUrl,
      serviceRoleKey
    );
    toolResults.push(adoptionResult);
    adoptionData = adoptionResult.data;

    // Also call benchmarking analysis for technology reports
    if (adoptionResult.success && adoptionData) {
      console.log(`📈 Analyzing benchmarks for ${subject}`);
      const benchmarkResult = await callTool(
        'analyze_adoption_benchmarks',
        {
          technology: subject,
          industry: contextData[0]?.industry || '',
          benchmarks: [] // Let the function use defaults
        },
        supabaseUrl,
        serviceRoleKey
      );
      toolResults.push(benchmarkResult);
    }
  }

  if (result.success) {
    console.log(`✅ Tool enrichment complete: Perplexity succeeded`);
  } else {
    console.log(`❌ Tool enrichment failed: ${result.error}`);
  }

  // Build enriched prompt section
  const enrichedPrompt = buildEnrichedPromptSection(toolResults, subject, reportType);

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
    
    // For adoption analysis and benchmarks, call directly instead of through execute-tool
    if (toolName === 'analyze_adoption_stage' || toolName === 'analyze_adoption_benchmarks') {
      const response = await fetch(`${supabaseUrl}/functions/v1/${toolName.replace(/_/g, '-')}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceRoleKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(params)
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
    }
    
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

function buildEnrichedPromptSection(toolResults: ToolResult[], subject: string, reportType: string): string {
  const successfulResults = toolResults.filter(r => r.success);
  
  if (successfulResults.length === 0) {
    return '';
  }

  let prompt = `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
  prompt += `🔍 REAL-TIME INTELLIGENCE (Perplexity Sonar Pro)\n`;
  prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;

  // Perplexity provides comprehensive, cited intelligence
  const perplexityResult = successfulResults.find(r => r.toolName === 'research_perplexity');
  if (perplexityResult?.data?.choices?.[0]?.message?.content) {
    prompt += perplexityResult.data.choices[0].message.content;
    prompt += `\n\n`;
  }

  // Add adoption analysis if available (for technology reports)
  const adoptionResult = successfulResults.find(r => r.toolName === 'analyze_adoption_stage');
  const benchmarkResult = successfulResults.find(r => r.toolName === 'analyze_adoption_benchmarks');
  
  if (adoptionResult?.data) {
    prompt += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    prompt += `📊 ADOPTION LIFECYCLE ANALYSIS WITH BENCHMARKS\n`;
    prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    prompt += `Current Stage: ${adoptionResult.data.currentStage}\n`;
    prompt += `Maturity Score: ${adoptionResult.data.maturityScore}/100\n`;
    prompt += `Market Penetration: ${adoptionResult.data.marketPenetration}%\n`;
    prompt += `Adoption Velocity: ${adoptionResult.data.adoptionVelocity}\n\n`;
    prompt += `Analysis: ${adoptionResult.data.reasoning}\n\n`;
    
    if (benchmarkResult?.data) {
      prompt += `\n🎯 BENCHMARK COMPARISON:\n`;
      prompt += `Most Similar: ${benchmarkResult.data.insights?.mostSimilar}\n`;
      prompt += `Summary: ${benchmarkResult.data.insights?.summary}\n\n`;
      prompt += `Strategic Implications: ${benchmarkResult.data.insights?.strategicImplications}\n\n`;
    }
    
    prompt += `⚠️ **CRITICAL**: You MUST include the AdoptionCurves component with adoption data:\n\n`;
    
    // Always include adoption data, benchmark data is optional
    const adoptionCurvesData = {
      analysis: adoptionResult.data,
      ...(benchmarkResult?.data && { benchmarkAnalysis: benchmarkResult.data })
    };
    
    prompt += `\`\`\`json\n${JSON.stringify(adoptionCurvesData, null, 2)}\n\`\`\`\n\n`;
    prompt += `Use this EXACT structure in your response to render adoption curves${benchmarkResult?.data ? ' with benchmarks' : ''}.\n\n`;
  }

  prompt += `⚡ **Instructions**: Use this intelligence to:\n`;
  prompt += `- Ground the report in current, cited facts\n`;
  prompt += `- Include recent pricing, features, and market data\n`;
  prompt += `- Reference authoritative sources\n`;
  prompt += `- Provide accurate competitive analysis\n`;
  if (reportType === 'technology' && adoptionResult?.data) {
    prompt += `- Include the AdoptionCurves component with adoption analysis and benchmark comparison data\n`;
    prompt += `- Place the AdoptionCurves component in a prominent position within the report\n`;
  }
  prompt += `\n`;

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
    // Convert camelCase to snake_case for database
    const dbProgress: Record<string, any> = {
      slug,
      stage: progress.stage,
      progress: progress.progress,
      updated_at: new Date().toISOString()
    };

    // Map camelCase to snake_case
    if (progress.currentSection !== undefined) dbProgress.current_section = progress.currentSection;
    if (progress.sectionsComplete !== undefined) dbProgress.sections_complete = progress.sectionsComplete;
    if (progress.sectionsTotal !== undefined) dbProgress.sections_total = progress.sectionsTotal;
    if (progress.chartsGenerated !== undefined) dbProgress.charts_generated = progress.chartsGenerated;
    if (progress.chartsTarget !== undefined) dbProgress.charts_target = progress.chartsTarget;
    if (progress.estimatedTimeRemaining !== undefined) dbProgress.estimated_time_remaining = progress.estimatedTimeRemaining;
    if (progress.toolCallsCompleted !== undefined) dbProgress.tool_calls_completed = progress.toolCallsCompleted;
    if (progress.toolCallsTotal !== undefined) dbProgress.tool_calls_total = progress.toolCallsTotal;

    const response = await fetch(`${supabaseUrl}/rest/v1/report_progress`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'apikey': serviceRoleKey,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=merge-duplicates'
      },
      body: JSON.stringify(dbProgress)
    });

    if (!response.ok) {
      console.error('Failed to update progress:', await response.text());
    }
  } catch (error) {
    console.error('Error updating progress:', error);
  }
}
