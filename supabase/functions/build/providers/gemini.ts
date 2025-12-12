/**
 * Google Gemini API provider
 * PRIMARY provider for one-shot report generation using Gemini 2.5 Pro (Deep Research)
 */

import { GEMINI_API_URL, GEMINI_TIMEOUT_MS } from '../config.ts';

// Gemini 2.5 Pro supports up to 65K output tokens for complete report generation
const GEMINI_MAX_OUTPUT_TOKENS = 65536;

/**
 * Generate content using Google Gemini 2.5 Pro (Deep Research)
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
  
  console.log(`[${requestId}] 🚀 [PRIMARY] Calling Gemini 2.5 Pro (Deep Research)...`);
  console.log(`[${requestId}] ⏱️ Timeout: ${timeoutMs}ms, Max tokens: ${GEMINI_MAX_OUTPUT_TOKENS}`);
  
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
      maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS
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
    console.log(`[${requestId}] 📥 Gemini 2.5 Pro response received after ${(duration/1000).toFixed(1)}s, status: ${response.status}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${requestId}] ❌ Gemini error response: ${errorText.slice(0, 500)}`);
      throw new Error(`Gemini error ${response.status}: ${errorText.slice(0, 200)}`);
    }
    
    const data = await response.json() as { 
      candidates?: Array<{ 
        content?: { parts?: Array<{ text?: string }> },
        finishReason?: string 
      }> 
    };
    
    if (!data.candidates?.[0]?.content?.parts?.[0]?.text) {
      console.error(`[${requestId}] ❌ Invalid Gemini response structure:`, JSON.stringify(data).slice(0, 500));
      throw new Error('Invalid Gemini response structure');
    }
    
    const content = data.candidates[0].content.parts[0].text;
    const finishReason = data.candidates?.[0]?.finishReason;
    
    console.log(`[${requestId}] ✅ [PRIMARY] Gemini 2.5 Pro succeeded in ${(duration/1000).toFixed(1)}s (finishReason: ${finishReason})`);
    
    // Warn if truncated but don't fail
    if (finishReason === 'MAX_TOKENS') {
      console.warn(`[${requestId}] ⚠️ Response may be truncated (MAX_TOKENS). Consider increasing timeout or reducing content.`);
    }
    
    return content;
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Gemini 2.5 Pro timed out after ${timeoutMs}ms`);
    }
    throw err;
  }
}
