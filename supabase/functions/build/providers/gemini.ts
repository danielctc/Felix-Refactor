/**
 * Google Gemini API provider
 * Primary fallback for content generation
 */

import { GEMINI_API_URL, GEMINI_TIMEOUT_MS } from '../config.ts';
// Note: Using gemini-2.5-pro (Deep Research model) via config.ts

/**
 * Generate content using Google Gemini Direct API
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
  
  console.log(`[${requestId}] 🔄 [FALLBACK 1] Calling Google Gemini Direct API...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms`);
  
  const startTime = Date.now();
  
  const payload = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${systemPrompt}\n\n${userMessage}` }]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      maxOutputTokens: 16384
    }
  };
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    const duration = Date.now() - startTime;
    console.log(`[${requestId}] 📥 Gemini response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Gemini error response: ${errorText.slice(0, 500)}`);
      throw new Error(`Gemini error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    
    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      console.error(`[${requestId}] ❌ Invalid Gemini response structure:`, JSON.stringify(data).slice(0, 500));
      throw new Error('Invalid Gemini response structure');
    }
    
    const content = data.candidates[0].content.parts[0].text;
    
    console.log(`[${requestId}] ✅ [FALLBACK 1] Gemini Direct succeeded in ${(duration/1000).toFixed(1)}s`);
    return content;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Gemini timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}
