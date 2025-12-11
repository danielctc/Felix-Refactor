// AI-powered chart generation using Perplexity

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ChartSpec {
  type: 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter';
  title: string;
  xAxisKey: string;
  dataKey: string;
  data: Array<{ [key: string]: string | number }>;
  section_hint?: string;
  extraction_method: 'ai';
}

interface PerplexityResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Authentication: Require service role key
  const authHeader = req.headers.get('Authorization');
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  
  if (!authHeader || authHeader !== `Bearer ${serviceRoleKey}`) {
    console.error('❌ Unauthorized: Invalid or missing service role key');
    return new Response(JSON.stringify({ error: "Unauthorized", charts: [] }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json() as { markdown?: string; reportTitle?: string };
    const { markdown, reportTitle } = body;

    if (!markdown) {
      throw new Error("Markdown content is required");
    }

    const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
    if (!PERPLEXITY_API_KEY) {
      throw new Error("PERPLEXITY_API_KEY is not configured");
    }

    console.log(`🤖 Starting AI chart extraction for "${reportTitle || 'report'}"`);
    console.log(`📄 Content length: ${markdown.length} characters`);

    // Truncate content if too long (Perplexity has token limits)
    const maxContentLength = 15000;
    const truncatedMarkdown = markdown.length > maxContentLength 
      ? markdown.slice(0, maxContentLength) + "\n...[content truncated]..."
      : markdown;

    const systemPrompt = `You are a data visualization expert. Analyze research reports and extract data that can be visualized as charts.

Your task is to identify 4-6 distinct data visualizations from the content. You MUST use VARIETY in chart types.

MANDATORY CHART DISTRIBUTION (follow this order of priority):
1. First chart: PIE (market share, breakdown, composition - any "parts of whole" data)
2. Second chart: LINE or AREA (trends over time, growth, projections, yearly data)
3. Third chart: RADAR (capability scores, feature comparisons, ratings across dimensions)
4. Fourth chart: BAR (rankings, top N comparisons, category values)
5. Fifth/Sixth: Mix of any type not yet used, or SCATTER if correlation data exists

CHART TYPE SELECTION RULES:
- PIE: Market share %, adoption rates %, budget allocation, category breakdown (2-7 segments, values sum to ~100)
- LINE: Year-over-year trends, growth trajectories, price changes over time
- AREA: Revenue growth, cumulative metrics, volume over time periods
- RADAR: Technology capabilities (1-10 scale), vendor comparisons across metrics, feature ratings
- SCATTER: Correlation data (cost vs benefit, size vs performance)
- BAR: Rankings, "Top 5/10" lists, single-dimension comparisons

CRITICAL: Do NOT create more than 2 bar charts. Prioritize pie, line, radar, and area charts.

OUTPUT FORMAT: Return ONLY valid JSON (no markdown, no code blocks):
{
  "charts": [
    {
      "type": "pie|line|area|radar|scatter|bar",
      "title": "Clear descriptive title",
      "xAxisKey": "label",
      "dataKey": "value",
      "data": [
        { "label": "Category Name", "value": 123 }
      ],
      "section_hint": "Section heading where this data appears (optional)"
    }
  ]
}

DATA RULES:
- Extract REAL numbers from the text (percentages, dollar amounts, counts, scores)
- Each chart needs at least 3 data points (except scatter which needs pairs)
- PIE: percentages summing to ~100, or proportional values
- LINE/AREA: chronological order (earliest to latest)
- RADAR: scores on 1-10 or 1-100 scale, 4-8 dimensions

If report lacks variety of data, create radar charts by synthesizing comparative scores mentioned qualitatively.`;

    const userPrompt = `Analyze this research report and extract 4-6 visualizable data sets.

IMPORTANT: Create chart variety - aim for: 1 pie, 1-2 line/area, 1 radar, and only 1-2 bar charts maximum.

Report Content:
${truncatedMarkdown}`;

    console.log('📡 Calling Perplexity API...');

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.1,
        max_tokens: 4000,
        return_images: false,
        return_related_questions: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Perplexity API error:', response.status, errorText);
      throw new Error(`Perplexity API error: ${response.status}`);
    }

    const perplexityData = await response.json() as PerplexityResponse;
    const content = perplexityData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No response from Perplexity");
    }

    console.log('📥 Received Perplexity response');

    // Parse JSON from response (handle potential markdown code blocks)
    let jsonContent = content.trim();
    if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    let parsedData: { charts: ChartSpec[] };
    try {
      parsedData = JSON.parse(jsonContent);
    } catch (parseError) {
      console.error('❌ JSON parse error:', parseError);
      console.log('Raw content:', content);
      throw new Error("Failed to parse Perplexity response as JSON");
    }

    if (!parsedData.charts || !Array.isArray(parsedData.charts)) {
      throw new Error("Invalid response structure: missing charts array");
    }

    // Validate and normalize charts
    const validCharts: ChartSpec[] = [];
    const typeCounts = new Map<string, number>();

    for (const chart of parsedData.charts) {
      // Validate required fields
      if (!chart.type || !chart.title || !chart.data || !Array.isArray(chart.data)) {
        console.log(`⚠️ Skipping invalid chart: missing required fields`);
        continue;
      }

      // Validate chart type
      const validTypes = ['bar', 'line', 'area', 'pie', 'radar', 'scatter'];
      if (!validTypes.includes(chart.type)) {
        console.log(`⚠️ Invalid chart type "${chart.type}", defaulting to bar`);
        chart.type = 'bar';
      }

      // Validate data has at least 3 meaningful points
      if (chart.data.length < 3) {
        console.log(`⚠️ Skipping "${chart.title}": not enough data points (${chart.data.length} < 3)`);
        continue;
      }

      // Ensure data has proper structure - NORMALIZE TO label/value format
      const xKey = chart.xAxisKey || 'label';
      let actualDataKey = chart.dataKey || 'value';
      
      // Find actual numeric key in the data if dataKey doesn't exist
      const firstDataPoint = chart.data[0] || {};
      const allKeys = Object.keys(firstDataPoint);
      const numericKeys = allKeys.filter(k => {
        const val = firstDataPoint[k];
        return k !== xKey && (typeof val === 'number' || !isNaN(parseFloat(String(val).replace(/[,$%]/g, ''))));
      });
      
      // If dataKey doesn't exist in data, use the first numeric key
      if (!allKeys.includes(actualDataKey) && numericKeys.length > 0) {
        actualDataKey = numericKeys[0];
        console.log(`🔄 Remapped dataKey from "${chart.dataKey}" to "${actualDataKey}"`);
      }
      
      const normalizedData = chart.data.map(d => {
        const normalized: { [key: string]: string | number } = {};
        
        // Get the x-axis value (label)
        const xValue = d[xKey] || d['label'] || d['name'] || d['category'] || 'Unknown';
        normalized['label'] = typeof xValue === 'string' ? xValue : String(xValue);
        
        // Get the primary value
        const rawValue = d[actualDataKey] ?? d['value'] ?? d['amount'] ?? 0;
        if (typeof rawValue === 'number') {
          normalized['value'] = rawValue;
        } else if (typeof rawValue === 'string') {
          const num = parseFloat(rawValue.replace(/[,$%]/g, ''));
          normalized['value'] = isNaN(num) ? 0 : num;
        } else {
          normalized['value'] = 0;
        }
        
        return normalized;
      });

      // QUALITY CHECK: Skip charts with useless/forced data
      const values = normalizedData.map(d => d.value as number);
      const nonZeroValues = values.filter(v => v !== 0 && !isNaN(v));
      const uniqueValues = new Set(values);
      const maxValue = Math.max(...values);
      const minValue = Math.min(...values);
      
      // Skip if all values are zero or near-zero
      if (nonZeroValues.length < 2) {
        console.log(`⚠️ Skipping "${chart.title}": insufficient non-zero values (${nonZeroValues.length})`);
        continue;
      }
      
      // Skip if all values are identical (no variance)
      if (uniqueValues.size === 1) {
        console.log(`⚠️ Skipping "${chart.title}": all values identical (${values[0]})`);
        continue;
      }
      
      // Skip if range is suspiciously small (likely made-up data)
      if (maxValue > 0 && (maxValue - minValue) / maxValue < 0.01) {
        console.log(`⚠️ Skipping "${chart.title}": negligible variance (${minValue}-${maxValue})`);
        continue;
      }
      
      // Skip if labels are all generic/placeholder
      const labels = normalizedData.map(d => d.label as string);
      const genericLabels = labels.filter(l => 
        /^(item|category|data|point|value)\s*\d*$/i.test(l) || 
        l === 'Unknown' ||
        l.length < 2
      );
      if (genericLabels.length > labels.length / 2) {
        console.log(`⚠️ Skipping "${chart.title}": too many generic labels`);
        continue;
      }

      // Track type usage
      const typeCount = typeCounts.get(chart.type) || 0;
      typeCounts.set(chart.type, typeCount + 1);

      validCharts.push({
        type: chart.type,
        title: chart.title,
        xAxisKey: 'label',  // Always use normalized keys
        dataKey: 'value',   // Always use normalized keys
        data: normalizedData,
        section_hint: chart.section_hint,
        extraction_method: 'ai'
      });

      console.log(`✅ Valid chart: "${chart.title}" (${chart.type}, ${normalizedData.length} points)`);
    }

    // Log diversity stats
    console.log(`📊 Chart type diversity: ${Array.from(typeCounts.entries()).map(([t, c]) => `${t}(${c})`).join(', ')}`);
    console.log(`✅ Generated ${validCharts.length} valid AI charts`);

    return new Response(JSON.stringify({ 
      success: true,
      charts: validCharts,
      diversity: Object.fromEntries(typeCounts)
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Error in generate-report-charts-ai:', error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: errorMessage,
      charts: []
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
