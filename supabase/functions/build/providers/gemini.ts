/**
 * Google Gemini API provider
 * PRIMARY provider for one-shot report generation using Gemini 2.5 Pro (Deep Research)
 */

import { GEMINI_API_URL, GEMINI_TIMEOUT_MS } from '../config.ts';

// Gemini 2.5 Pro supports up to 65K output tokens for complete report generation
const GEMINI_MAX_OUTPUT_TOKENS = 65536;

/**
 * Extract JSON from text response that may contain markdown code blocks
 */
function extractJsonFromText(text: string): string {
  // Try to extract JSON from markdown code blocks first
  const jsonBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim();
  }
  
  // Try to find raw JSON object or array
  const jsonMatch = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (jsonMatch) {
    return jsonMatch[1].trim();
  }
  
  // Return as-is if no JSON found
  return text.trim();
}

/**
 * Generate content using Google Gemini 2.5 Pro (Deep Research)
 * Uses Google Search grounding for real-time data
 */
export async function generateWithGemini(
  requestId: string,
  systemPrompt: string,
  userMessage: string,
  timeoutMs: number = GEMINI_TIMEOUT_MS
): Promise<string> {
  const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  
  console.log(`[${requestId}] 🚀 [PRIMARY] Calling Gemini 2.5 Pro with Google Search grounding...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms, Max tokens: ${GEMINI_MAX_OUTPUT_TOKENS}`);
  
  const startTime = Date.now();
  
  // NOTE: Google Search grounding is incompatible with responseMimeType: 'application/json'
  // We must use text mode and extract JSON from the response
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\n${userMessage}\n\nIMPORTANT: Your response MUST be a valid JSON object. Do not include any text before or after the JSON.` }]
      }
    ],
    generationConfig: {
      maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS
      // NOTE: responseMimeType: 'application/json' is NOT compatible with google_search grounding
    },
    // Enable Google Search grounding for real-time data across all report types
    tools: [
      { google_search: {} }
    ]
  };
  
  const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  
  const duration = Date.now() - startTime;
  console.log(`[${requestId}] 📥 Gemini 2.5 Pro response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error(`[${requestId}] ❌ Gemini error response: ${errorText.slice(0, 500)}`);
    throw new Error(`Gemini error ${response.status}: ${errorText.slice(0, 200)}`);
  }
  
  const data = await response.json() as { 
    candidates?: Array<{ 
      content?: { parts?: Array<{ text?: string }> },
      finishReason?: string,
      groundingMetadata?: {
        searchEntryPoint?: { renderedContent?: string },
        groundingChunks?: Array<{ web?: { uri?: string, title?: string } }>,
        webSearchQueries?: string[]
      }
    }> 
  };
  
  // Log grounding metadata if available
  const groundingMetadata = data.candidates?.[0]?.groundingMetadata;
  if (groundingMetadata) {
    const searchQueries = groundingMetadata.webSearchQueries || [];
    const sources = groundingMetadata.groundingChunks?.length || 0;
    console.log(`[${requestId}] 🔍 Google Search grounding used: ${searchQueries.length} queries, ${sources} sources`);
    if (searchQueries.length > 0) {
      console.log(`[${requestId}] 🔍 Search queries: ${searchQueries.slice(0, 3).join(', ')}${searchQueries.length > 3 ? '...' : ''}`);
    }
  }
  
  if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error(`[${requestId}] ❌ Invalid Gemini response structure:`, JSON.stringify(data).slice(0, 500));
    throw new Error('Invalid Gemini response structure');
  }
  
  const rawContent = data.candidates[0].content.parts[0].text;
  const finishReason = data.candidates?.[0]?.finishReason;
  
  // Extract JSON from the text response (may be wrapped in markdown code blocks)
  const content = extractJsonFromText(rawContent);
  
  console.log(`[${requestId}] ✅ [PRIMARY] Gemini 2.5 Pro (Deep Research) succeeded in ${(duration/1000).toFixed(1)}s (finishReason: ${finishReason})`);
  console.log(`[${requestId}] 📊 Response length: ${rawContent.length} chars, extracted JSON: ${content.length} chars`);
  
  // Log grounding success summary
  if (groundingMetadata) {
    const sources = groundingMetadata.groundingChunks?.slice(0, 3).map(c => c.web?.title).filter(Boolean) || [];
    if (sources.length > 0) {
      console.log(`[${requestId}] 🌐 Google Deep Research sources: ${sources.join(', ')}`);
    }
  }
  
  // Warn if truncated but don't fail
  if (finishReason === 'MAX_TOKENS') {
    console.warn(`[${requestId}] ⚠️ Response may be truncated (MAX_TOKENS). Consider increasing timeout or reducing content.`);
  }
  
  return content;
}
