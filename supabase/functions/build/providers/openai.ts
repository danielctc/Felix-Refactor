/**
 * OpenAI GPT-5 API provider
 * Primary provider for content and chart generation
 */

import { OPENAI_API_URL, OPENAI_MODEL, OPENAI_TIMEOUT_MS } from '../config.ts';
import { fetchWithTimeout } from '../utils/index.ts';
import { repairJSON, cleanupThesysContent } from '../utils/index.ts';

/**
 * Generate charts using OpenAI GPT-5
 */
export async function generateChartsWithOpenAI(
  requestId: string,
  subject: string,
  contentSummary: string,
  chartSystemPrompt: string,
  chartUserMessage: string
): Promise<any[]> {
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const chartPayload = {
    model: OPENAI_MODEL,
    messages: [
      { role: 'system', content: chartSystemPrompt },
      { role: 'user', content: chartUserMessage }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: 4096
  };
  
  console.log(`[${requestId}] 📊 Calling OpenAI for chart generation...`);
  
  const chartResponse = await fetchWithTimeout(
    OPENAI_API_URL,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(chartPayload),
    },
    120000, // 2 minute timeout for charts
    requestId,
    1 // 1 retry = 2 total attempts
  );
  
  if (!chartResponse.ok) {
    const errorText = await chartResponse.text();
    throw new Error(`OpenAI API error ${chartResponse.status}: ${errorText.slice(0, 200)}`);
  }
  
  const chartResponseText = await chartResponse.text();
  
  // Apply robust JSON repair to chart response
  let chartData;
  try {
    chartData = JSON.parse(chartResponseText);
  } catch (parseError) {
    console.warn(`[${requestId}] ⚠️ Chart response JSON parse failed, attempting repair...`);
    const { repaired, fixes } = repairJSON(chartResponseText);
    if (fixes.length > 0) {
      console.log(`[${requestId}] 🔧 Applied JSON repairs to chart response: ${fixes.join(', ')}`);
    }
    chartData = JSON.parse(repaired);
  }
  
  if (!chartData.choices?.[0]?.message) {
    throw new Error('Invalid OpenAI response structure');
  }
  
  let chartContent = chartData.choices[0].message.content;
  chartContent = cleanupThesysContent(chartContent);
  
  // Apply robust JSON repair to chart content
  let chartJSON;
  try {
    chartJSON = JSON.parse(chartContent);
  } catch (parseError) {
    console.warn(`[${requestId}] ⚠️ Chart content JSON parse failed, attempting repair...`);
    const { repaired, fixes } = repairJSON(chartContent);
    if (fixes.length > 0) {
      console.log(`[${requestId}] 🔧 Applied JSON repairs to chart content: ${fixes.join(', ')}`);
    }
    chartJSON = JSON.parse(repaired);
  }
  
  return extractChartsFromResponse(chartJSON);
}

/**
 * Helper to extract charts from various response formats
 */
export function extractChartsFromResponse(chartJSON: any): any[] {
  let charts = [];
  
  console.log('[Build] Extracting charts from response structure:', Object.keys(chartJSON));
  
  if (chartJSON.charts) {
    console.log('[Build] Found charts array with', chartJSON.charts.length, 'items');
    charts = chartJSON.charts;
  } else if (chartJSON.component?.component) {
    console.log('[Build] Found nested component structure');
    const innerComponent = chartJSON.component;
    if (innerComponent.component === 'Card' && Array.isArray(innerComponent.props?.children)) {
      const chartComponents = innerComponent.props.children.filter((child: any) => 
        child.component && child.component !== 'Header'
      );
      console.log('[Build] Extracted', chartComponents.length, 'charts from Card children');
      
      charts = innerComponent.props.children.reduce((acc: any[], child: any, idx: number) => {
        if (child.component === 'Header') {
          return acc;
        }
        
        const header = innerComponent.props.children[idx - 1];
        if (header?.component === 'Header') {
          acc.push({
            component: 'Card',
            props: {
              children: [header, child]
            }
          });
        } else {
          acc.push(child);
        }
        return acc;
      }, []);
    } else if (Array.isArray(innerComponent)) {
      charts = innerComponent;
    }
  } else if (chartJSON.component === 'Card' && Array.isArray(chartJSON.props?.children)) {
    console.log('[Build] Found Card with children');
    const children = chartJSON.props.children;
    const chartIndices: number[] = [];
    
    children.forEach((child: any, idx: number) => {
      if (child.component && child.component !== 'Header' && 
          ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'].includes(child.component)) {
        chartIndices.push(idx);
      }
    });
    
    charts = chartIndices.map((chartIdx) => {
      const header = chartIdx > 0 && children[chartIdx - 1]?.component === 'Header' 
        ? children[chartIdx - 1] 
        : null;
      
      return {
        component: 'Card',
        props: {
          children: header ? [header, children[chartIdx]] : [children[chartIdx]]
        }
      };
    });
    
    console.log('[Build] Extracted', charts.length, 'charts with headers from Card');
  } else if (Array.isArray(chartJSON)) {
    charts = chartJSON;
  }
  
  console.log('[Build] Final extracted chart count:', charts.length);
  return charts;
}
