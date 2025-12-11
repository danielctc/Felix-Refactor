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

Your task is to identify 4-6 distinct data visualizations from the content. For EACH visualization, choose the MOST APPROPRIATE chart type:

CHART TYPE SELECTION RULES:
- PIE: For market share, percentage breakdowns, composition data (2-7 segments only). Use when showing "parts of a whole".
- LINE: For trends over time, yearly progressions, growth rates. Must have time on X-axis.
- AREA: For cumulative/stacked data over time periods, showing magnitude changes. Good for showing volume/quantity over time.
- RADAR: For comparing multiple metrics across few entities (3-8 metrics, 1-3 entities). Good for capability scores, ratings, feature comparisons.
- SCATTER: For showing correlations between two numeric variables. Needs two numeric axes.
- BAR: For rankings, comparisons, top N lists. Default for category vs. value comparisons.

DIVERSITY REQUIREMENT: You MUST use at least 3 different chart types. Do NOT use the same type more than twice.

OUTPUT FORMAT: Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:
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
- Extract REAL numbers from the text (percentages, dollar amounts, counts, etc.)
- Each chart needs at least 2 data points
- For PIE charts: values should sum to ~100 if showing percentages
- For LINE/AREA charts: data should be sorted by time (earliest to latest)
- For RADAR charts: provide scores/ratings (typically 1-10 or 1-100 scale)
- Use "label" and "value" as the default key names unless the data has natural category names

If you cannot find enough data for 4 charts, return fewer. Quality over quantity.`;

    const userPrompt = `Analyze this research report and extract 4-6 visualizable data sets. Remember to use at least 3 different chart types (pie, line, area, radar, scatter, bar).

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

      // Validate data has at least 2 points
      if (chart.data.length < 2) {
        console.log(`⚠️ Skipping "${chart.title}": not enough data points`);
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
