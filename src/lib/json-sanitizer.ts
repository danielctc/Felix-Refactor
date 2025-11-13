export interface SanitizationResult {
  success: boolean;
  data?: any;
  cleanedJson?: string;
  corrections?: string[];
  error?: {
    message: string;
    line?: number;
    snippet?: string;
    suggestion?: string;
  };
}

export function sanitizeJSON(content: string): SanitizationResult {
  const corrections: string[] = [];
  let cleaned = content;

  try {
    // Remove BOM
    if (cleaned.charCodeAt(0) === 0xFEFF) {
      cleaned = cleaned.slice(1);
      corrections.push("Removed BOM character");
    }

    // Trim whitespace
    cleaned = cleaned.trim();

    // Remove markdown code blocks
    if (cleaned.startsWith('```json') || cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
      corrections.push("Removed markdown code blocks");
    }

    // Remove single-line comments
    const commentRegex = /\/\/.*$/gm;
    if (commentRegex.test(cleaned)) {
      cleaned = cleaned.replace(commentRegex, '');
      corrections.push("Removed single-line comments");
    }

    // Remove multi-line comments
    const multiCommentRegex = /\/\*[\s\S]*?\*\//g;
    if (multiCommentRegex.test(cleaned)) {
      cleaned = cleaned.replace(multiCommentRegex, '');
      corrections.push("Removed multi-line comments");
    }

    // Replace smart quotes with regular quotes
    const smartQuotes = /[\u201C\u201D\u2018\u2019]/g;
    if (smartQuotes.test(cleaned)) {
      cleaned = cleaned
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'");
      corrections.push("Replaced smart quotes with regular quotes");
    }

    // Remove trailing commas before closing braces/brackets
    const trailingCommaRegex = /,(\s*[}\]])/g;
    if (trailingCommaRegex.test(cleaned)) {
      const matches = cleaned.match(trailingCommaRegex);
      cleaned = cleaned.replace(trailingCommaRegex, '$1');
      corrections.push(`Removed ${matches?.length || 0} trailing comma(s)`);
    }

    // Try to parse
    const parsed = JSON.parse(cleaned);

    return {
      success: true,
      data: parsed,
      cleanedJson: cleaned,
      corrections: corrections.length > 0 ? corrections : undefined,
    };
  } catch (error: any) {
    // Extract line number and position from error
    const match = error.message.match(/position (\d+)/);
    const position = match ? parseInt(match[1]) : null;
    
    let line: number | undefined;
    let snippet: string | undefined;
    let suggestion: string | undefined;

    if (position !== null) {
      const lines = cleaned.split('\n');
      let charCount = 0;
      
      for (let i = 0; i < lines.length; i++) {
        charCount += lines[i].length + 1; // +1 for newline
        if (charCount >= position) {
          line = i + 1;
          
          // Get snippet (3 lines before and after)
          const start = Math.max(0, i - 2);
          const end = Math.min(lines.length, i + 3);
          snippet = lines.slice(start, end)
            .map((l, idx) => {
              const lineNum = start + idx + 1;
              const marker = lineNum === line ? '→ ' : '  ';
              return `${marker}${lineNum}: ${l}`;
            })
            .join('\n');
          
          break;
        }
      }

      // Provide suggestions based on error type
      if (error.message.includes('Unexpected token')) {
        suggestion = "Check for missing quotes, commas, or brackets around the highlighted line";
      } else if (error.message.includes('Unexpected end')) {
        suggestion = "The JSON is incomplete. Check for missing closing brackets or braces";
      } else if (error.message.includes('Unexpected string')) {
        suggestion = "Check for missing commas between fields or array elements";
      }
    }

    return {
      success: false,
      error: {
        message: error.message,
        line,
        snippet,
        suggestion,
      },
      corrections: corrections.length > 0 ? corrections : undefined,
    };
  }
}

export function formatJSON(json: string): string {
  try {
    const parsed = JSON.parse(json);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return json;
  }
}
