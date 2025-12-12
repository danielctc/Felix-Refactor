/**
 * Chart Generation Functions
 * Handles chart generation, retry logic, and explanations
 */

import { OPENAI_API_URL, OPENAI_MODEL } from '../config.ts';

export async function retryChartGeneration(options: {
  requestId: string;
  subject: string;
  contentData: any;
  placeholders?: Array<{ placeholder: string; type: string; title: string; path: string[] }>;
}): Promise<{ charts: any[] }> {
  const { requestId, subject, contentData, placeholders = [] } = options;
  
  const contentSummary = JSON.stringify(contentData, null, 2).slice(0, 15000);
  
  const targetCount = placeholders.length || 10;
  const requiredChartsList = placeholders.length > 0
    ? placeholders.map((p, i) => `${i + 1}. ${p.type}: "${p.title}"`).join('\n')
    : 'Generate 10 diverse charts';
  
  const retrySystemPrompt = `You are a data visualization expert. Your ONLY task is to generate EXACTLY ${targetCount} VISUAL CHARTS.

CRITICAL: Generate COMPLETE Card components with charts inside. DO NOT generate text, tables, or lists.

${placeholders.length > 0 ? `YOU MUST generate these EXACT charts with these EXACT titles:\n${requiredChartsList}` : ''}

REQUIRED OUTPUT (exactly ${targetCount} charts):
{
  "charts": [
    {
      "component": "Card",
      "props": {
        "children": [
          {"component": "Header", "props": {"title": "${placeholders.length > 0 ? 'EXACT TITLE FROM LIST ABOVE' : 'Chart Title'}", "subtitle": "Description"}},
          {"component": "RadarChart", "props": {"chartData": {"data": {"labels": [...], "series": [...]}}}}
        ]
      }
    },
    ... ${targetCount - 1} more charts ...
  ]
}

${placeholders.length === 0 ? `CHART DISTRIBUTION:
- 3 RadarChart (capabilities, features, performance)
- 3 BarChart (pricing, comparison, distribution)
- 2 LineChart (trends, growth)
- 2 PieChart (market share, segments)` : ''}

Generate realistic business data. Return ONLY the JSON structure above.`;

  const retryUserMessage = `Generate exactly ${targetCount} visual charts for: ${subject}

Use this content for data extraction:
${contentSummary}

${placeholders.length > 0 ? `YOU MUST generate these exact charts:\n${requiredChartsList}` : ''}

Return format: {"charts": [chart1, chart2, ..., chart${targetCount}]}`;

  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.error(`[${requestId}] OPENAI_API_KEY not configured for chart retry`);
    return { charts: [] };
  }

  const retryPayload = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: retrySystemPrompt },
      { role: 'user', content: retryUserMessage }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: 8192
  };

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(retryPayload),
    });

    if (!response.ok) {
      console.error(`[${requestId}] Chart retry failed: ${response.status}`);
      return { charts: [] };
    }

    const responseText = await response.text();
    const data = JSON.parse(responseText);
    
    let content = data.choices[0].message.content;
    content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
    content = content.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    
    const chartJSON = JSON.parse(content);
    
    if (chartJSON.charts && Array.isArray(chartJSON.charts)) {
      console.log(`[${requestId}] ✅ Retry generated ${chartJSON.charts.length} charts`);
      return { charts: chartJSON.charts };
    }
    
    return { charts: [] };
  } catch (error) {
    console.error(`[${requestId}] Chart retry error:`, error);
    return { charts: [] };
  }
}

export async function generateChartExplanations(
  requestId: string,
  subject: string,
  charts: any[]
): Promise<Map<string, string>> {
  const explanations = new Map<string, string>();
  
  const systemPrompt = `You are a technical writing specialist using UK English spelling. Generate concise, professional 2-3 sentence explanations for data visualisations.
  
Format: Brief context sentence + what the chart shows + why it matters.
Example: "Cost structures vary significantly across deployment models. This comparison shows pricing tiers and feature availability at each level. Understanding these differences helps optimise budget allocation."`;

  const userPrompt = `Subject: ${subject}

Generate a 2-3 sentence explanation for each of these charts:
${charts.map((c: any, i: number) => {
  const chartType = c.component === 'Card' 
    ? c.props?.children?.find((ch: any) => ['RadarChart', 'BarChart', 'LineChart', 'PieChart'].includes(ch.component))?.component 
    : c.component;
  const title = c.props?.title || c.props?.children?.[0]?.props?.title || `Chart ${i + 1}`;
  return `${i + 1}. ${chartType}: ${title}`;
}).join('\n')}

Return JSON: {"explanations": ["text1", "text2", ...]}`;

  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    console.error(`[${requestId}] OPENAI_API_KEY not configured for chart explanations`);
    return explanations;
  }

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 2048
      }),
    });

    if (response.ok) {
      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const content = JSON.parse(data.choices?.[0]?.message?.content || '{}');
      charts.forEach((chart, i) => {
        const chartId = `chart-${i}`;
        explanations.set(chartId, content.explanations[i] || '');
      });
    }
  } catch (error) {
    console.error(`[${requestId}] Failed to generate chart explanations:`, error);
  }

  return explanations;
}
