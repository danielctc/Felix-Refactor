const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function analyzeChartType(params: {
  data: any[];
  context: string;
  dataDescription: string;
  previousTypes: string[];
}): Promise<{ type: 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter', source: 'perplexity' | 'heuristic' }> {
  const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
  
  if (!PERPLEXITY_API_KEY) {
    console.log('⚠️ No Perplexity API key, using heuristics');
    const type = recommendChartTypeHeuristic(params.data, params.previousTypes);
    return { type, source: 'heuristic' };
  }

  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-sonar-small-128k-online',
        messages: [
          {
            role: 'system',
            content: `You are a data visualization expert. Return ONLY one word: bar, line, area, pie, radar, or scatter.

Rules:
- scatter: for correlations with 2 numeric axes
- pie: for 2-7 categories with percentages/proportions
- radar: for 3-8 dimensional comparisons
- line: for time trends with single metric
- area: for cumulative trends or time series with multiple metrics
- bar: for category comparisons`
          },
          {
            role: 'user',
            content: `Context: ${params.context}\n\nDescription: ${params.dataDescription}\n\nData sample: ${JSON.stringify(params.data.slice(0, 3))}\n\nBest chart type?`
          }
        ],
        temperature: 0.2,
        max_tokens: 10,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Perplexity API failed (${response.status}):`, errorText.substring(0, 200));
      throw new Error(`API returned ${response.status}`);
    }
    
    const result = await response.json() as any;
    const type = result.choices?.[0]?.message?.content?.trim().toLowerCase();
    
    if (['bar', 'line', 'area', 'pie', 'radar', 'scatter'].includes(type)) {
      console.log(`✅ Perplexity recommended: ${type}`);
      return { type: type as any, source: 'perplexity' };
    }
    
    console.warn(`⚠️ Perplexity returned invalid type: "${type}", falling back to heuristic`);
  } catch (error) {
    console.error('❌ Perplexity API error:', error);
  }
  
  const type = recommendChartTypeHeuristic(params.data, params.previousTypes);
  console.log(`🔧 Using heuristic: ${type}`);
  return { type, source: 'heuristic' };
}

// Select best 8 charts with diversity
function selectBestCharts(allCharts: any[], maxCharts: number): any[] {
  if (allCharts.length <= maxCharts) {
    console.log(`✅ Already have ${allCharts.length} charts (≤ ${maxCharts})`);
    return allCharts;
  }

  console.log(`🎯 Selecting ${maxCharts} diverse charts from ${allCharts.length} candidates`);
  
  // Priority scoring: AI > Table > Regex, with diversity bonus
  const typeCounts = new Map<string, number>();
  const selectedCharts: any[] = [];
  
  // Sort by extraction method priority
  const prioritized = [...allCharts].sort((a, b) => {
    const priorityScore = (chart: any) => {
      if (chart.extraction_method === 'ai') return 3;
      if (chart.extraction_method === 'table') return 2;
      return 1;
    };
    return priorityScore(b) - priorityScore(a);
  });
  
  for (const chart of prioritized) {
    if (selectedCharts.length >= maxCharts) break;
    
    const typeCount = typeCounts.get(chart.type) || 0;
    
    // Add chart if:
    // 1. We don't have 2 of this type yet, OR
    // 2. We have very few charts selected (< 4) and need variety
    if (typeCount < 2 || selectedCharts.length < 4) {
      selectedCharts.push(chart);
      typeCounts.set(chart.type, typeCount + 1);
      console.log(`✅ Selected: "${chart.title}" (${chart.type}, ${chart.extraction_method})`);
    } else {
      console.log(`⏭️ Skipped: "${chart.title}" (${chart.type}, already have ${typeCount})`);
    }
  }
  
  // If still under max, add remaining charts
  if (selectedCharts.length < maxCharts) {
    for (const chart of prioritized) {
      if (selectedCharts.length >= maxCharts) break;
      if (!selectedCharts.includes(chart)) {
        selectedCharts.push(chart);
        console.log(`✅ Added extra: "${chart.title}" (${chart.type}, ${chart.extraction_method})`);
      }
    }
  }
  
  console.log(`📊 Final selection: ${selectedCharts.length} charts with diversity:`);
  const finalTypes = new Map<string, number>();
  selectedCharts.forEach(c => {
    const count = finalTypes.get(c.type) || 0;
    finalTypes.set(c.type, count + 1);
  });
  console.log(`   Types: ${Array.from(finalTypes.entries()).map(([type, count]) => `${type}(${count})`).join(', ')}`);
  
  return selectedCharts;
}

function recommendChartTypeHeuristic(data: any[], previousTypes: string[]): 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter' {
  if (!data || data.length === 0) return 'bar';
  
  const keys = Object.keys(data[0] || {});
  const numericKeys = keys.filter(key => typeof data[0][key] === 'number');
  const dataLength = data.length;
  
  // Variety algorithm: avoid repeating same type twice in a row
  const lastType = previousTypes[previousTypes.length - 1];
  const secondLastType = previousTypes[previousTypes.length - 2];
  const avoidType = (lastType === secondLastType) ? lastType : null;
  
  // Time series detection
  const hasTimeKey = keys.some(k => 
    k.toLowerCase().includes('year') || 
    k.toLowerCase().includes('month') ||
    k.toLowerCase().includes('date')
  );
  
  // Scatter: 2 numeric columns, no time key, good data points for correlation
  if (!hasTimeKey && numericKeys.length === 2 && dataLength >= 5 && dataLength <= 50 && avoidType !== 'scatter') {
    return 'scatter';
  }
  
  // Pie: few categories (2-7), single metric, likely proportions
  if (dataLength >= 2 && dataLength <= 7 && numericKeys.length === 1 && avoidType !== 'pie') {
    const hasPercentage = keys.some(k => k.toLowerCase().includes('percentage') || k.toLowerCase().includes('percent'));
    if (hasPercentage || dataLength <= 5) return 'pie';
  }
  
  // Radar: multi-dimensional comparison (3-8 metrics for 1-3 items)
  if (numericKeys.length >= 3 && numericKeys.length <= 8 && dataLength >= 1 && dataLength <= 3 && avoidType !== 'radar') {
    return 'radar';
  }
  
  // Line: time series with single metric
  if (hasTimeKey && numericKeys.length === 1 && avoidType !== 'line') {
    return 'line';
  }
  
  // Area: time series with multiple metrics or cumulative data
  if (hasTimeKey && numericKeys.length > 1 && avoidType !== 'area') {
    return 'area';
  }
  
  // Bar: default for category comparisons (but now less common due to variety)
  if (avoidType === 'bar' && dataLength >= 3 && dataLength <= 7) {
    // Try to use something else if we just used bar
    if (numericKeys.length >= 3) return 'radar';
    if (numericKeys.length === 1 && dataLength <= 6) return 'pie';
  }
  
  return 'bar';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json() as { reportId?: string };
    const { reportId } = body;

    if (!reportId) {
      throw new Error("Report ID is required");
    }

    console.log(`Processing charts for report ${reportId}`);

    // Fetch the report
    const { data: report, error: fetchError } = await supabase
      .from("research_reports")
      .select("output_data")
      .eq("id", reportId)
      .single();

    if (fetchError || !report) {
      throw new Error(`Failed to fetch report: ${fetchError?.message}`);
    }

    let markdown = report.output_data?.output?.content || "";
    const basis = report.output_data?.output?.basis || [];
    
    if (!markdown) {
      console.log("No markdown content found, skipping chart processing");
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No content to process" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Process citations FIRST
    markdown = processCitations(markdown, basis);

    // Multi-stage extraction: AI → Tables → Regex
    console.log('🎯 Starting multi-stage chart extraction');
    
    let rawCharts: any[] = [];
    let extractionStats = { ai: 0, table: 0, regex: 0 };

    // Stage 1: Try AI extraction
    const aiCharts = await extractChartsWithAI(markdown);
    if (aiCharts.length > 0) {
      rawCharts = aiCharts;
      extractionStats.ai = aiCharts.length;
      console.log(`✅ AI extraction successful: ${aiCharts.length} charts`);
    }

    // Stage 2: Parse markdown tables (always run to supplement AI)
    const tableCharts = parseMarkdownTables(markdown);
    if (tableCharts.length > 0) {
      rawCharts = [...rawCharts, ...tableCharts];
      extractionStats.table = tableCharts.length;
      console.log(`✅ Table parsing found ${tableCharts.length} additional charts`);
    }

    // Stage 3: Fallback to regex patterns if we have few charts
    if (rawCharts.length < 5) {
      console.log('⚠️ Few charts extracted, trying regex patterns...');
      const regexCharts = extractMetricsFromMarkdown(markdown);
      // Only add regex charts that aren't duplicates
      const regexUnique = regexCharts.filter(rc => 
        !rawCharts.some(ec => ec.title === rc.title)
      );
      if (regexUnique.length > 0) {
        rawCharts = [...rawCharts, ...regexUnique];
        extractionStats.regex = regexUnique.length;
        console.log(`✅ Regex patterns found ${regexUnique.length} additional charts`);
      }
    }

    console.log(`📊 Total extraction stats: AI=${extractionStats.ai}, Tables=${extractionStats.table}, Regex=${extractionStats.regex}, Total=${rawCharts.length}`);

    if (!rawCharts || rawCharts.length === 0) {
      console.log("❌ No extractable metrics found with any method");
      
      // Update report with cleaned markdown (citations processed)
      await supabase
        .from("research_reports")
        .update({
          output_data: {
            ...report.output_data,
            output: {
              ...report.output_data.output,
              content: markdown
            }
          },
          updated_at: new Date().toISOString(),
        })
        .eq("id", reportId);
      
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No metrics found for charts, but citations processed" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Analyze chart types with variety tracking
    const previousTypes: string[] = [];
    const allChartsWithTypes = await Promise.all(
      rawCharts.map(async (chart, index) => {
        const result = await analyzeChartType({
          data: chart.data,
          context: chart.title,
          dataDescription: `Chart showing ${chart.dataKey} by ${chart.xAxisKey}`,
          previousTypes: previousTypes
        });
        
        previousTypes.push(result.type);
        
        console.log(`📊 Chart ${index + 1}: "${chart.title}" → ${result.type} (${result.source}, ${chart.extraction_method})`);
        
        return {
          ...chart,
          type: result.type,
          source: result.source
        };
      })
    );

    // Limit to max 8 charts with diversity
    console.log(`🎯 Selecting best 8 charts from ${allChartsWithTypes.length} candidates`);
    const chartData = selectBestCharts(allChartsWithTypes, 8);

    // Store chart data AND cleaned markdown
    const { error: updateError } = await supabase
      .from("research_reports")
      .update({
        output_data: {
          ...report.output_data,
          output: {
            ...report.output_data.output,
            content: markdown // Store cleaned markdown with processed citations
          },
          chart_data: chartData
        },
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportId);

    if (updateError) {
      throw new Error(`Failed to update report with chart data: ${updateError.message}`);
    }

    console.log(`Successfully processed ${chartData.length} chart(s) for report ${reportId}`);

    return new Response(JSON.stringify({ 
      success: true, 
      chartsProcessed: chartData.length,
      message: "Charts processed successfully" 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error processing report charts:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// AI-powered chart extraction with retry logic
async function extractChartsWithAI(markdown: string): Promise<any[]> {
  const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
  
  if (!LOVABLE_API_KEY) {
    console.log('⚠️ No Lovable API key, skipping AI extraction');
    return [];
  }

  console.log('🤖 Attempting AI-powered chart extraction...');

  // Retry logic with exponential backoff for 401 errors
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${LOVABLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.5-flash',
          messages: [
            {
              role: 'system',
              content: 'You extract chart data from research reports. Return a JSON array of chart objects.'
            },
            {
              role: 'user',
              content: `Analyze this FULL research report and extract numerical data suitable for charts. Look for markdown tables (with | separators), percentages, growth rates, time series, financial data, and regional distributions.

For each dataset found, return a JSON object with:
{
  "title": "descriptive title",
  "data": [{"label": "x", "value": 123}, ...],
  "dataKey": "value",
  "xAxisKey": "label",
  "extraction_method": "ai"
}

Target: 8-12 distinct charts with diverse types.

Report content:
${markdown}`
            }
          ],
          tools: [{
            type: "function",
            function: {
              name: "extract_charts",
              description: "Extract chart data from report",
              parameters: {
                type: "object",
                properties: {
                  charts: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        title: { type: "string" },
                        data: { type: "array" },
                        dataKey: { type: "string" },
                        xAxisKey: { type: "string" },
                        extraction_method: { type: "string" }
                      },
                      required: ["title", "data", "dataKey", "xAxisKey"]
                    }
                  }
                },
                required: ["charts"]
              }
            }
          }],
          tool_choice: { type: "function", function: { name: "extract_charts" } }
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ AI extraction failed (attempt ${attempt}/${3}): ${response.status}`);
        console.error(`Response body: ${errorText.substring(0, 500)}`);
        
        // Retry on 401 (rate limit or auth issue)
        if (response.status === 401 && attempt < 3) {
          const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 2s, 4s
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise<void>(resolve => setTimeout(() => resolve(), delay));
          continue;
        }
        
        return [];
      }

      const result = await response.json() as any;
      const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
      
      if (toolCall?.function?.arguments) {
        const parsed = JSON.parse(toolCall.function.arguments);
        const charts = parsed.charts || [];
        console.log(`✅ AI extracted ${charts.length} charts`);
        return charts.map((c: any) => ({
          ...c,
          extraction_method: 'ai'
        }));
      }

      console.log('⚠️ No tool call in AI response, skipping AI extraction');
      return [];
    } catch (error) {
      console.error(`❌ AI extraction error (attempt ${attempt}/${3}):`, error);
      if (attempt === 3) return [];
    }
  }
  
  return [];
}

// Process citations in markdown
function processCitations(markdown: string, basis: any[]): string {
  if (!basis || basis.length === 0) {
    console.log('⚠️ No citations to process');
    return markdown;
  }

  console.log(`📚 Processing citations from ${basis.length} basis entries`);
  
  // Collect all citations
  const allCitations: Array<{ url: string; title: string; excerpt?: string }> = [];
  const citationMap = new Map<string, number>(); // Maps citation ID to citation number
  
  basis.forEach((entry: any) => {
    if (entry.citations && Array.isArray(entry.citations)) {
      entry.citations.forEach((citation: any) => {
        if (citation.url && !allCitations.some(c => c.url === citation.url)) {
          allCitations.push({
            url: citation.url,
            title: citation.title || citation.url,
            excerpt: citation.excerpt
          });
        }
      });
    }
  });

  if (allCitations.length === 0) {
    console.log('⚠️ No valid citations found');
    return markdown;
  }

  console.log(`✅ Found ${allCitations.length} unique citations`);

  // Replace [CITE:xxx] markers with numbered references
  let processedMarkdown = markdown;
  let citationCounter = 0;
  
  // Find all citation markers
  const citeRegex = /\[CITE:([^\]]+)\]/g;
  processedMarkdown = processedMarkdown.replace(citeRegex, (match, citationId) => {
    if (!citationMap.has(citationId)) {
      citationCounter++;
      citationMap.set(citationId, citationCounter);
    }
    const citationNumber = citationMap.get(citationId);
    return `[${citationNumber}]`;
  });

  // Append references section
  if (citationMap.size > 0) {
    processedMarkdown += '\n\n## References\n\n';
    
    // Map citation numbers back to URLs
    const citationEntries = Array.from(citationMap.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([citationId, number]) => {
        // Try to find matching citation by ID or index
        const citation = allCitations[number - 1] || allCitations[0];
        return `[${number}] ${citation.title} - ${citation.url}`;
      });
    
    processedMarkdown += citationEntries.join('\n');
    console.log(`✅ Added ${citationEntries.length} references to markdown`);
  }

  return processedMarkdown;
}

// Parse markdown tables with fixed regex
function parseMarkdownTables(markdown: string): any[] {
  const charts: any[] = [];
  console.log('📊 Parsing markdown tables...');

  // Find table separators first (more reliable)
  const separatorRegex = /\n\s*\|([\s:|-]+\|)+\s*\n/g;
  let match;
  let tableCount = 0;

  while ((match = separatorRegex.exec(markdown)) !== null) {
    try {
      const separatorIndex = match.index;
      
      // Find header row (line BEFORE separator)
      const beforeSeparator = markdown.substring(0, separatorIndex);
      const headerRowMatch = beforeSeparator.match(/\|([^\n]+)\|\s*$/);
      if (!headerRowMatch) continue;
      
      const headers = headerRowMatch[1].split('|').map(h => h.trim()).filter(h => h);
      
      // Skip if it looks like a title row (single cell or mostly empty)
      if (headers.length <= 1 || headers.filter(h => h).length <= 1) {
        console.log(`⚠️ Skipping single-cell row as title`);
        continue;
      }
      
      tableCount++;
      
      // Find data rows (lines AFTER separator)
      const afterSeparator = markdown.substring(separatorIndex + match[0].length);
      const dataRowsMatch = afterSeparator.match(/^((?:\s*\|[^\n]+\|\s*\n?)+)/);
      if (!dataRowsMatch) continue;
      
      const rows = dataRowsMatch[1].trim().split('\n');
      const data: any[] = [];
      
      for (const row of rows) {
        const cells = row.split('|').map(c => c.trim()).filter(c => c);
        if (cells.length === headers.length) {
          const rowData: any = {};
          headers.forEach((header, i) => {
            const cell = cells[i];
            // Try to parse as number (removing commas, %, £, $)
            const cleaned = cell.replace(/[,£$%]/g, '').trim();
            const num = parseFloat(cleaned);
            rowData[header] = !isNaN(num) ? num : cell;
          });
          data.push(rowData);
        }
      }

      if (data.length >= 2) {
        // Find the label column
        const labelKey = headers.find(h => 
          h.toLowerCase().includes('year') ||
          h.toLowerCase().includes('name') ||
          h.toLowerCase().includes('category') ||
          h.toLowerCase().includes('region') ||
          h.toLowerCase().includes('sector')
        ) || headers[0];

        // Find numeric columns
        const numericKeys = headers.filter(h => {
          return data.every(row => typeof row[h] === 'number');
        });

        if (numericKeys.length > 0) {
          // Get context (100 chars before table)
          const context = markdown.substring(Math.max(0, separatorIndex - 150), separatorIndex);
          const titleMatch = context.match(/#{1,3}\s+([^\n]+)/);
          const title = titleMatch ? titleMatch[1].trim() : `Table ${tableCount}`;

          // Create chart for first numeric column
          charts.push({
            title,
            data: data.map(row => ({
              label: String(row[labelKey]),
              value: row[numericKeys[0]]
            })),
            dataKey: 'value',
            xAxisKey: 'label',
            extraction_method: 'table'
          });
          console.log(`✅ Extracted chart from table: "${title}" with ${data.length} rows, ${numericKeys.length} numeric columns`);
        }
      }
    } catch (error) {
      console.error(`⚠️ Error parsing table ${tableCount}:`, error);
    }
  }

  console.log(`📊 Found ${charts.length} charts from ${tableCount} tables`);
  return charts;
}

function extractMetricsFromMarkdown(markdown: string): any[] {
  const charts: any[] = [];
  console.log("Starting regex-based chart extraction from markdown length:", markdown.length);

  // Enhanced Pattern 1: Investment amounts - "£X billion", "$X billion"
  const investmentData: Map<string, number> = new Map();
  const investmentPattern = /(?:£|$|€)(\d+(?:\.\d+)?)\s*(?:billion|bn|million|mn|m)\s+(?:in|of|for|invested|investment|funding|raised)(?:[^.]{0,80}?(?:in|for)\s+(\d{4}))?/gi;
  
  let match;
  while ((match = investmentPattern.exec(markdown)) !== null) {
    let value = parseFloat(match[1]);
    const unit = match[0].toLowerCase();
    const year = match[2] || 'Current';
    
    // Convert to billions for consistency
    if (unit.includes('million') || unit.includes('mn') || unit.includes('m')) {
      value = value / 1000;
    }
    
    if (value > 0.1) { // At least £100M
      investmentData.set(year, Math.max(investmentData.get(year) || 0, value));
    }
  }
  
  if (investmentData.size >= 2) {
    const data = Array.from(investmentData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => {
        if (a.year === 'Current') return 1;
        if (b.year === 'Current') return -1;
        return parseInt(a.year) - parseInt(b.year);
      });
    charts.push({
      type: 'bar',
      title: 'Investment & Funding (£ Billion)',
      dataKey: 'value',
      xAxisKey: 'label',
      data,
      extraction_method: 'regex'
    });
    console.log("Added investment chart with", data.length, "data points");
  }

  // Enhanced Pattern 2: Growth percentages - "X% growth", "increased by X%"
  const growthData: Array<{metric: string, percentage: number}> = [];
  const growthPattern = /(?:growth|increase|rise|expansion)\s+of\s+(?:approximately\s+)?(\d{1,3})%|(?:grew|increased|rose)\s+by\s+(\d{1,3})%/gi;
  
  while ((match = growthPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1] || match[2]);
    if (percentage >= 5 && percentage <= 200) {
      const context = markdown.substring(Math.max(0, match.index - 100), match.index).toLowerCase();
      let metric = 'Growth';
      
      if (context.includes('revenue')) metric = 'Revenue Growth';
      else if (context.includes('employ')) metric = 'Employment Growth';
      else if (context.includes('firm') || context.includes('company')) metric = 'Firm Growth';
      else if (context.includes('adoption')) metric = 'Adoption Growth';
      
      growthData.push({ metric, percentage });
    }
  }
  
  if (growthData.length >= 2) {
    const uniqueGrowth = new Map<string, number>();
    growthData.forEach(item => {
      if (!uniqueGrowth.has(item.metric) || uniqueGrowth.get(item.metric)! < item.percentage) {
        uniqueGrowth.set(item.metric, item.percentage);
      }
    });
    
    if (uniqueGrowth.size >= 2) {
      const data = Array.from(uniqueGrowth.entries()).map(([metric, percentage]) => ({
        metric,
        percentage
      }));
      charts.push({
        type: 'bar',
        title: 'Growth Rates (%)',
        dataKey: 'percentage',
        xAxisKey: 'metric',
        data,
        extraction_method: 'regex'
      });
      console.log("Added growth rates chart with", data.length, "data points");
    }
  }

  // Original Pattern 1: AI Firm Growth
  const firmData: Map<string, number> = new Map();
  const firmPattern = /(?:over\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+(?:AI\s+)?(?:firms?|companies)\s+(?:in|for)\s+(\d{4})/gi;
  const firmGrowthPattern = /(?:growing|increased?)\s+(?:by\s+)?\*{0,2}(\d{1,3})%\*{0,2}[^.]{0,100}?(?:to\s+(?:over\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+(?:firms?|companies)\s+in\s+(\d{4}))/gi;
  
  while ((match = firmPattern.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 100) {
      firmData.set(year, Math.max(firmData.get(year) || 0, count));
    }
  }
  
  // Extract growth rates to calculate previous year
  while ((match = firmGrowthPattern.exec(markdown)) !== null) {
    const growthRate = parseInt(match[1]);
    const currentCount = parseInt(match[2].replace(/,/g, ''));
    const year = match[3];
    if (growthRate > 0 && currentCount > 100) {
      firmData.set(year, currentCount);
      // Calculate previous year value
      const previousCount = Math.round(currentCount / (1 + growthRate / 100));
      const previousYear = String(parseInt(year) - 1);
      if (!firmData.has(previousYear) || firmData.get(previousYear)! < previousCount) {
        firmData.set(previousYear, previousCount);
      }
    }
  }
  
  console.log("Firm data extracted:", firmData.size, "entries", Array.from(firmData.entries()));
  if (firmData.size >= 2) {
    const data = Array.from(firmData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'AI Firm Growth Over Time',
      dataKey: 'value',
      xAxisKey: 'label',
      data,
      extraction_method: 'regex'
    });
    console.log("Added firm growth chart with", data.length, "data points");
  } else {
    console.log("Not enough firm data points:", firmData.size);
  }

  // Chart 2: AI Employment Growth - looking for employment numbers
  const empData: Map<string, number> = new Map();
  // Matches: "total of **86,139** in 2024" or "86,139 people in 2024"
  const empPattern = /(?:total of\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+(?:people|workers|employees|individuals|AI-related employment)\s+(?:in|for)\s+(\d{4})/gi;
  const empGrowthPattern = /employment.*?increased?\s+(?:by\s+)?\*{0,2}(\d{1,3})%\*{0,2}[^.]{0,100}?(?:to\s+(?:a total of\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+in\s+(\d{4}))/gi;
  
  while ((match = empPattern.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 10000 && count < 200000) {
      empData.set(year, Math.max(empData.get(year) || 0, count));
    }
  }
  
  // Extract growth rates
  while ((match = empGrowthPattern.exec(markdown)) !== null) {
    const growthRate = parseInt(match[1]);
    const currentCount = parseInt(match[2].replace(/,/g, ''));
    const year = match[3];
    if (growthRate > 0 && currentCount > 10000) {
      empData.set(year, currentCount);
      const previousCount = Math.round(currentCount / (1 + growthRate / 100));
      const previousYear = String(parseInt(year) - 1);
      if (!empData.has(previousYear) || empData.get(previousYear)! < previousCount) {
        empData.set(previousYear, previousCount);
      }
    }
  }
  
  console.log("Employment data extracted:", empData.size, "entries", Array.from(empData.entries()));
  if (empData.size >= 2) {
    const data = Array.from(empData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'AI Employment Growth',
      dataKey: 'value',
      xAxisKey: 'label',
      data,
      extraction_method: 'regex'
    });
    console.log("Added employment chart with", data.length, "data points");
  } else {
    console.log("Not enough employment data points:", empData.size);
  }

  // Chart 3: GDP Impact Projections - "£79.3 billion by 2035"
  const gdpData: Map<string, number> = new Map();
  // Matches: "**£79.3 billion**" or "£79.3 billion by 2035"
  const gdpPattern = /\*{0,2}£(\d+(?:\.\d+)?)\s*billion\*{0,2}[^0-9]{0,50}?(?:by|in|to)\s+(\d{4})/gi;
  
  while ((match = gdpPattern.exec(markdown)) !== null) {
    const value = parseFloat(match[1]);
    const year = match[2];
    if (value && year) {
      gdpData.set(year, Math.max(gdpData.get(year) || 0, value));
    }
  }
  
  if (gdpData.size >= 2) {
    const data = Array.from(gdpData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'Projected GDP Impact (£ Billion)',
      dataKey: 'value',
      xAxisKey: 'label',
      data,
      extraction_method: 'regex'
    });
    console.log("Added GDP projection chart with", data.length, "data points");
  }

  // Chart 4: AI Adoption Trends - "from **55%** to **75%**"
  const adoptionData: Array<{category: string, before: number, after: number}> = [];
  // Matches: "from **55%** in 2023 to **75%** in 2024" or similar
  const adoptionPattern = /(?:from|increased from)\s+\*{0,2}(\d{1,3})%\*{0,2}\s+(?:in \d{4}\s+)?(?:to|in \d{4} to)\s+\*{0,2}(\d{1,3})%\*{0,2}/gi;
  
  while ((match = adoptionPattern.exec(markdown)) !== null) {
    const before = parseInt(match[1]);
    const after = parseInt(match[2]);
    if (before > 0 && after > before && after <= 100) {
      const contextStart = Math.max(0, match.index - 100);
      const contextEnd = Math.min(markdown.length, match.index + match[0].length + 50);
      const context = markdown.substring(contextStart, contextEnd).toLowerCase();
      
      let category = "AI Adoption";
      if (context.includes("generative ai") || context.includes("gen ai")) {
        category = "Generative AI";
      } else if (context.includes("overall") || context.includes("general")) {
        category = "Overall AI";
      }
      
      adoptionData.push({ category, before, after });
    }
  }
  
  if (adoptionData.length >= 1) {
    const data = adoptionData.map(item => [
      { category: item.category, year: "Before", percentage: item.before },
      { category: item.category, year: "After", percentage: item.after }
    ]).flat();
    
    charts.push({
      type: 'bar',
      title: 'AI Adoption Trends (%)',
      dataKey: 'percentage',
      xAxisKey: 'year',
      data,
      extraction_method: 'regex'
    });
    console.log("Added adoption trends chart with", adoptionData.length, "categories");
  }

  // Chart 5: Barriers to AI Adoption - "**71%** of businesses report"
  const barrierData: Array<{barrier: string, percentage: number}> = [];
  // Matches: "**71%** of businesses report a lack of AI skills"
  const barrierPattern = /\*{0,2}(\d{1,3})%\*{0,2}\s+of\s+(?:businesses|companies|firms)\s+(?:report|cite|identify|mention)[^.]{0,150}?(?:lack of |shortage of |constraint.*?)?(AI\s+)?(skills?|computing|infrastructure|data|talent|cost|power)/gi;
  
  while ((match = barrierPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    const barrier = match[3]?.toLowerCase() || '';
    
    if (percentage > 10 && percentage <= 100 && barrier) {
      let barrierName = barrier;
      if (barrier.includes("skill")) barrierName = "Skills Gap";
      else if (barrier.includes("comput") || barrier.includes("infrastructure")) barrierName = "Computing Resources";
      else if (barrier.includes("data")) barrierName = "Data Quality";
      else if (barrier.includes("cost")) barrierName = "Cost";
      else if (barrier.includes("talent")) barrierName = "Talent Shortage";
      
      barrierData.push({ barrier: barrierName, percentage });
    }
  }
  
  // Deduplicate barriers
  const uniqueBarriers = new Map<string, number>();
  barrierData.forEach(item => {
    if (!uniqueBarriers.has(item.barrier) || uniqueBarriers.get(item.barrier)! < item.percentage) {
      uniqueBarriers.set(item.barrier, item.percentage);
    }
  });
  
  if (uniqueBarriers.size >= 2) {
    const data = Array.from(uniqueBarriers.entries())
      .map(([barrier, percentage]) => ({ barrier, percentage }))
      .sort((a, b) => b.percentage - a.percentage);
    charts.push({
      type: 'bar',
      title: 'Barriers to AI Adoption (%)',
      dataKey: 'percentage',
      xAxisKey: 'barrier',
      layout: 'vertical',
      data,
      extraction_method: 'regex'
    });
    console.log("Added barriers chart with", data.length, "data points");
  }

  // Chart 6: Regional Distribution - "75% in London"
  const regData: Array<{region: string, percentage: number}> = [];
  const regPattern = /(?:approximately\s+)?(\d{1,3})%\s+(?:of|in|account for).*?(?:London[^.]{0,80}?(?:South East|East of England)|registered office locations)/gi;
  
  while ((match = regPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    if (percentage > 10 && percentage <= 100) {
      const contextStart = Math.max(0, match.index - 50);
      const contextEnd = Math.min(markdown.length, match.index + match[0].length + 100);
      const context = markdown.substring(contextStart, contextEnd);
      
      if (context.includes("London") || context.includes("South East")) {
        regData.push({ region: "London, SE & East", percentage });
      } else {
        regData.push({ region: "Other Regions", percentage: 100 - percentage });
      }
    }
  }
  
  const uniqueRegions = new Map<string, number>();
  regData.forEach(item => {
    if (!uniqueRegions.has(item.region) || uniqueRegions.get(item.region)! < item.percentage) {
      uniqueRegions.set(item.region, item.percentage);
    }
  });
  
  if (uniqueRegions.size >= 2) {
    const data = Array.from(uniqueRegions.entries()).map(([region, percentage]) => ({
      region,
      percentage
    }));
    charts.push({
      type: 'bar',
      title: 'Regional Distribution of AI Firms (%)',
      dataKey: 'percentage',
      xAxisKey: 'region',
      layout: 'vertical',
      data,
      extraction_method: 'regex'
    });
    console.log("Added regional distribution chart with", data.length, "data points");
  }

  console.log(`Extracted ${charts.length} total charts from markdown`);
  return charts; // Return all charts, no limit
}
