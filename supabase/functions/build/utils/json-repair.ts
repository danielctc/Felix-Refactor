/**
 * JSON repair and parsing utilities
 * Handles common issues from AI providers (markdown blocks, trailing commas, etc.)
 */

import type { JSONRepairResult } from '../types.ts';

/**
 * Robust JSON repair utility - handles Gemini and other AI provider quirks
 */
export function repairJSON(jsonString: string): JSONRepairResult {
  const fixes: string[] = [];
  let repaired = jsonString.trim();
  
  // Remove BOM if present
  if (repaired.charCodeAt(0) === 0xFEFF) {
    repaired = repaired.slice(1);
    fixes.push('Removed BOM');
  }
  
  // Remove markdown code blocks (common Gemini issue)
  if (repaired.includes('```json') || repaired.includes('```')) {
    repaired = repaired.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
    fixes.push('Removed markdown code blocks');
  }
  
  // Extract JSON from surrounding text
  const firstBrace = repaired.indexOf('{');
  const lastBrace = repaired.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
    const extracted = repaired.substring(firstBrace, lastBrace + 1);
    if (extracted !== repaired) {
      repaired = extracted;
      fixes.push('Extracted JSON from text');
    }
  }
  
  // Fix trailing commas before ] or }
  const beforeTrailing = repaired;
  repaired = repaired.replace(/,(\s*[}\]])/g, '$1');
  if (repaired !== beforeTrailing) fixes.push('Removed trailing commas');
  
  // Fix missing commas between properties (common Gemini issue)
  // Pattern: "value" followed by "key": without comma
  const beforeMissingComma = repaired;
  
  // Pattern 1: "value"\n"key": -> "value",\n"key":
  repaired = repaired.replace(/"(\s*)\n(\s*)"([^"]+)":/g, '",$1\n$2"$3":');
  
  // Pattern 2: }\n"key": -> },\n"key":
  repaired = repaired.replace(/}(\s*)\n(\s*)"([^"]+)":/g, '},$1\n$2"$3":');
  
  // Pattern 3: ]\n"key": -> ],\n"key":
  repaired = repaired.replace(/](\s*)\n(\s*)"([^"]+)":/g, '],$1\n$2"$3":');
  
  // Pattern 4: true/false/null/number followed by "key": without comma
  repaired = repaired.replace(/(true|false|null|\d+)(\s*)\n(\s*)"([^"]+)":/gi, '$1,$2\n$3"$4":');
  
  // Pattern 5: Handle }{ or ][ without comma (object/array concatenation)
  repaired = repaired.replace(/}(\s*){/g, '},$1{');
  repaired = repaired.replace(/](\s*)\[/g, '],$1[');
  
  // Pattern 6: Handle ]{ or }[ without comma
  repaired = repaired.replace(/](\s*){/g, '],$1{');
  repaired = repaired.replace(/}(\s*)\[/g, '},$1[');
  
  if (repaired !== beforeMissingComma) fixes.push('Added missing commas');
  
  // Fix unescaped newlines in strings
  repaired = repaired.replace(/([^\\])\\n(?=.*")/g, '$1\\\\n');
  
  // Fix single quotes to double quotes (common Gemini issue)
  const beforeQuotes = repaired;
  repaired = repaired.replace(/'([^']+)':/g, '"$1":');
  repaired = repaired.replace(/:\s*'([^']*)'/g, ': "$1"');
  if (repaired !== beforeQuotes) fixes.push('Fixed single quotes');
  
  // Try to close unterminated strings (count unescaped quotes)
  const quoteMatches = repaired.match(/(?<!\\)"/g) || [];
  if (quoteMatches.length % 2 !== 0) {
    repaired += '"';
    fixes.push('Closed unterminated string');
  }
  
  // Balance brackets and braces
  const openBraces = (repaired.match(/{/g) || []).length;
  const closeBraces = (repaired.match(/}/g) || []).length;
  const openBrackets = (repaired.match(/\[/g) || []).length;
  const closeBrackets = (repaired.match(/]/g) || []).length;
  
  // Add missing closing brackets
  for (let i = 0; i < openBrackets - closeBrackets; i++) {
    repaired += ']';
  }
  if (openBrackets > closeBrackets) {
    fixes.push(`Added ${openBrackets - closeBrackets} closing brackets`);
  }
  
  // Add missing closing braces
  for (let i = 0; i < openBraces - closeBraces; i++) {
    repaired += '}';
  }
  if (openBraces > closeBraces) {
    fixes.push(`Added ${openBraces - closeBraces} closing braces`);
  }
  
  return { repaired, fixes };
}

/**
 * Safe JSON parse with robust repair fallback
 */
export function safeJSONParse(jsonString: string, requestId: string): any {
  try {
    return JSON.parse(jsonString);
  } catch (firstError) {
    console.warn(`[${requestId}] ⚠️ Initial JSON parse failed, attempting repair...`);
    try {
      const { repaired, fixes } = repairJSON(jsonString);
      if (fixes.length > 0) {
        console.log(`[${requestId}] 🔧 Applied JSON repairs: ${fixes.join(', ')}`);
      }
      const result = JSON.parse(repaired);
      console.log(`[${requestId}] ✅ JSON repair succeeded`);
      return result;
    } catch (repairError) {
      console.error(`[${requestId}] ❌ JSON repair also failed:`, repairError);
      // Log first 500 chars of problematic JSON for debugging
      console.error(`[${requestId}] 📄 Problematic JSON (first 500 chars): ${jsonString.substring(0, 500)}`);
      throw firstError; // Throw original error for better debugging
    }
  }
}

/**
 * Helper to cleanup Thesys content
 * Removes wrapper tags and decodes HTML entities
 */
export function cleanupThesysContent(content: string): string {
  // Strip <content> tags if present
  content = content.replace(/^\s*<content[^>]*>\s*/i, '').replace(/\s*<\/content>\s*$/i, '');
  
  // Decode HTML entities (multiple passes)
  let previousContent = '';
  let iterations = 0;
  while (content !== previousContent && iterations < 3) {
    previousContent = content;
    content = content
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&apos;/g, "'");
    iterations++;
  }
  
  return content;
}
