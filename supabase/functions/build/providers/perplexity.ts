/**
 * Perplexity Sonar Pro API provider
 * Secondary fallback for content generation (with web grounding)
 */

import { PERPLEXITY_TIMEOUT_MS } from '../config.ts';

const PERPLEXITY_API_URL = 'https://api.perplexity.ai/chat/completions';

/**
 * Generate content using Perplexity Sonar Pro
 */
export async function generateWithPerplexity(
  requestId: string,
  systemPrompt: string,
  userMessage: string,
  timeoutMs: number = PERPLEXITY_TIMEOUT_MS
): Promise<string> {
  const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
  if (!PERPLEXITY_API_KEY) {
    throw new Error('PERPLEXITY_API_KEY is not configured');
  }
  
  console.log(`[${requestId}] 🔄 [FALLBACK 2] Calling Perplexity Sonar Pro...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms`);
  
  const startTime = Date.now();
  
  const payload = {
    model: 'sonar-pro',
    messages: [
      { 
        role: 'system', 
        content: systemPrompt + '\n\nIMPORTANT: You MUST respond with valid JSON only. No markdown, no code blocks, just raw JSON.' 
      },
      { role: 'user', content: userMessage }
    ]
  };
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(PERPLEXITY_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] 📥 Perplexity response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Perplexity error response: ${errorText.slice(0, 500)}`);
      throw new Error(`Perplexity error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    if (!data.choices?.[0]?.message?.content) {
      console.error(`[${requestId}] ❌ Invalid Perplexity response structure:`, JSON.stringify(data).slice(0, 500));
      throw new Error('Invalid Perplexity response structure');
    }
    
    let content = data.choices[0].message.content;
    
    // Clean up potential markdown code blocks from Perplexity
    content = content.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
    content = content.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
    
    console.log(`[${requestId}] ✅ [FALLBACK 2] Perplexity succeeded in ${(duration/1000).toFixed(1)}s`);
    return content;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Perplexity timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}

/**
 * Generate charts using Perplexity Sonar Pro
 */
export async function generateChartsWithPerplexity(
  requestId: string,
  subject: string,
  contentSummary: string,
  chartSystemPrompt: string,
  chartUserMessage: string
): Promise<any[]> {
  const PERPLEXITY_API_KEY = Deno.env.get('PERPLEXITY_API_KEY');
  if (!PERPLEXITY_API_KEY) {
    throw new Error('PERPLEXITY_API_KEY is not configured');
  }
  
  console.log(`[${requestId}] 📊 Calling Perplexity Sonar Pro for chart generation...`);
  
  const startTime = Date.now();
  
  const payload = {
    model: 'sonar-pro',
    messages: [
      { 
        role: 'system', 
        content: chartSystemPrompt + '\n\nIMPORTANT: You MUST respond with valid JSON only. No markdown, no code blocks, just raw JSON.' 
      },
      { role: 'user', content: chartUserMessage }
    ]
  };
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout
  
  try {
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${PERPLEXITY_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] 📥 Perplexity chart response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Perplexity chart error: ${errorText.slice(0, 500)}`);
      throw new Error(`Perplexity chart error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    if (!data.choices?.[0]?.message?.content) {
      throw new Error('Invalid Perplexity chart response structure');
    }
    
    let content = data.choices[0].message.content;
    
    // Clean up potential markdown code blocks
    content = content.replace(/^```json\s*/i, '').replace(/\s*```$/i, '');
    content = content.replace(/^```\s*/i, '').replace(/\s*```$/i, '');
    
    // Parse and extract charts
    const { repairJSON } = await import('../utils/json-repair.ts');
    
    let chartJSON;
    try {
      chartJSON = JSON.parse(content);
    } catch (parseError) {
      console.warn(`[${requestId}] ⚠️ Perplexity chart JSON parse failed, attempting repair...`);
      const { repaired, fixes } = repairJSON(content);
      if (fixes.length > 0) {
        console.log(`[${requestId}] 🔧 Applied JSON repairs to Perplexity charts: ${fixes.join(', ')}`);
      }
      chartJSON = JSON.parse(repaired);
    }
    
    // Extract charts from the response
    const { extractChartsFromResponse } = await import('./openai.ts');
    const charts = extractChartsFromResponse(chartJSON);
    
    console.log(`[${requestId}] ✅ Perplexity generated ${charts.length} charts in ${(duration/1000).toFixed(1)}s`);
    return charts;
    
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Perplexity chart generation timed out after 120s`);
    }
    throw err;
  }
}
