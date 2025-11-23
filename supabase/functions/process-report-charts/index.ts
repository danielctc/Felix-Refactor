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

    const markdown = report.output_data?.output?.content || "";
    
    if (!markdown) {
      console.log("No markdown content found, skipping chart processing");
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No content to process" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No metrics found for charts" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Analyze chart types with variety tracking
    const previousTypes: string[] = [];
    const chartData = await Promise.all(
      rawCharts.map(async (chart, index) => {
        const result = await analyzeChartType({
          data: chart.data,
          context: chart.title,
          dataDescription: `Chart showing ${chart.dataKey} by ${chart.xAxisKey}`,
          previousTypes: previousTypes
        });
        
        previousTypes.push(result.type);
        
        console.log(`📊 Chart ${index + 1}: "${chart.title}" → ${result.type} (${result.source})`);
        
        return {
          ...chart,
          type: result.type,
          source: result.source
        };
      })
    );

    // Store chart data
    const { error: updateError } = await supabase
      .from("research_reports")
      .update({
        output_data: {
          ...report.output_data,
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

// AI-powered chart extraction
async function extractChartsWithAI(markdown: string): Promise<any[]> {
  const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
  
  if (!LOVABLE_API_KEY) {
    console.log('⚠️ No Lovable API key, skipping AI extraction');
    return [];
  }

  console.log('🤖 Attempting AI-powered chart extraction...');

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
            content: `Analyze this research report and extract ALL numerical data suitable for charts. Look for:
- Tables with numerical data
- Time series data (years, growth rates)
- Percentages and proportions
- Comparisons between categories
- Regional or demographic distributions
- Financial projections
- Employment/firm counts

For each dataset found, return a JSON object with:
{
  "title": "descriptive title",
  "data": [{"label": "x", "value": 123}, ...],
  "dataKey": "value",
  "xAxisKey": "label",
  "extraction_method": "ai"
}

Target: 8-15 charts total. Include ALL significant data points.

Report content:
${markdown.substring(0, 15000)}`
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
      console.error(`❌ AI extraction failed: ${response.status}`);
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

    console.log('⚠️ No tool call in AI response');
    return [];
  } catch (error) {
    console.error('❌ AI extraction error:', error);
    return [];
  }
}

// Parse markdown tables
function parseMarkdownTables(markdown: string): any[] {
  const charts: any[] = [];
  console.log('📊 Parsing markdown tables...');

  // Find all markdown tables (must have header separator |---|---|)
  const tableRegex = /\|(.+)\|\n\|[\s:|-]+\|\n((?:\|.+\|\n?)+)/g;
  let match;
  let tableCount = 0;

  while ((match = tableRegex.exec(markdown)) !== null) {
    tableCount++;
    const headers = match[1].split('|').map(h => h.trim()).filter(h => h);
    const rows = match[2].trim().split('\n');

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
      // Find the label column (first non-numeric or has year/name)
      const labelKey = headers.find(h => 
        h.toLowerCase().includes('year') ||
        h.toLowerCase().includes('name') ||
        h.toLowerCase().includes('category') ||
        h.toLowerCase().includes('region')
      ) || headers[0];

      // Find numeric columns
      const numericKeys = headers.filter(h => {
        return data.every(row => typeof row[h] === 'number');
      });

      if (numericKeys.length > 0) {
        // Get context (100 chars before table)
        const context = markdown.substring(Math.max(0, match.index - 100), match.index);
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
        console.log(`✅ Extracted chart from table: "${title}" with ${data.length} rows`);
      }
    }
  }

  console.log(`📊 Found ${charts.length} charts from ${tableCount} tables`);
  return charts;
}

function extractMetricsFromMarkdown(markdown: string): any[] {
  const charts: any[] = [];
  console.log("Starting regex-based chart extraction from markdown length:", markdown.length);

  // Chart 1: AI Firm Growth - looking for "5,800 firms in 2024" or "**5,800** firms"
  const firmData: Map<string, number> = new Map();
  // Matches: "over **5,800** firms in 2024" or "5,862 firms in 2024"
  const firmPattern = /(?:over\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+(?:AI\s+)?(?:firms?|companies)\s+(?:in|for)\s+(\d{4})/gi;
  const firmGrowthPattern = /(?:growing|increased?)\s+(?:by\s+)?\*{0,2}(\d{1,3})%\*{0,2}[^.]{0,100}?(?:to\s+(?:over\s+)?\*{0,2}(\d{1,3}(?:,\d{3})*)\*{0,2}\s+(?:firms?|companies)\s+in\s+(\d{4}))/gi;
  
  let match;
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
      data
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
      data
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
      data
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
      data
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
      data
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
      data
    });
    console.log("Added regional distribution chart with", data.length, "data points");
  }

  console.log(`Extracted ${charts.length} total charts from markdown`);
  return charts; // Return all charts, no limit
}
