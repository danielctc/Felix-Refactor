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
 * EXCEPT when they match the report subject (prevents contamination while allowing legitimate reports)
 * @param text - The text to sanitize
 * @param subject - The report subject (e.g., "IBM Power", "IP Fabric")
 * @returns Sanitized text with banned terms replaced
 */
export function replaceBannedTerms(text: string, subject?: string): string {
  if (!text || typeof text !== 'string') {
    return text;
  }
  
  let result = text;
  const normalizedSubject = subject?.toLowerCase() || '';
  
  for (const [banned, replacement] of Object.entries(BANNED_TERMS)) {
    // Skip if this banned term is actually the subject of the report
    if (normalizedSubject.includes(banned.toLowerCase())) {
      continue;
    }
    
    // Use word boundaries to avoid partial matches
    const regex = new RegExp(`\\b${banned}\\b`, 'g');
    result = result.replace(regex, replacement);
  }
  
  return result;
}

/**
 * Recursively replaces banned terms in objects and arrays
 * EXCEPT when they match the report subject (prevents contamination while allowing legitimate reports)
 * @param obj - The object to sanitize
 * @param subject - The report subject (e.g., "IBM Power", "IP Fabric")
 * @returns Sanitized object with banned terms replaced
 */
export function sanitizeObject<T>(obj: T, subject?: string): T {
  if (typeof obj === 'string') {
    return replaceBannedTerms(obj, subject) as T;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, subject)) as T;
  }
  
  if (obj && typeof obj === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value, subject);
    }
    return sanitized as T;
  }
  
  return obj;
}
