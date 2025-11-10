// @ts-nocheck
/**
 * Banned Terms Configuration and Replacement
 * Ensures reports never mention specific analyst firm names
 */

export const BANNED_TERMS: Record<string, string> = {
  "Gartner": "leading industry analyst reports",
  "gartner": "leading industry analyst reports",
  "GARTNER": "leading industry analyst reports",
  "Forrester": "market research analysts",
  "forrester": "market research analysts",
  "FORRESTER": "market research analysts",
  "IDC": "technology research firms",
  "idc": "technology research firms",
  "451 Research": "analyst insights",
  "451 research": "analyst insights",
};

/**
 * Replaces all banned terms in text with generic alternatives
 * @param text - The text to sanitize
 * @returns Sanitized text with banned terms replaced
 */
export function replaceBannedTerms(text: string): string {
  if (!text || typeof text !== 'string') {
    return text;
  }
  
  let result = text;
  
  for (const [banned, replacement] of Object.entries(BANNED_TERMS)) {
    // Use word boundaries to avoid partial matches
    const regex = new RegExp(`\\b${banned}\\b`, 'g');
    result = result.replace(regex, replacement);
  }
  
  return result;
}

/**
 * Recursively replaces banned terms in objects and arrays
 * @param obj - The object to sanitize
 * @returns Sanitized object with banned terms replaced
 */
export function sanitizeObject<T>(obj: T): T {
  if (typeof obj === 'string') {
    return replaceBannedTerms(obj) as T;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item)) as T;
  }
  
  if (obj && typeof obj === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized as T;
  }
  
  return obj;
}
