/**
 * Fixes malformed markdown tables where the header row has fewer columns than data rows.
 * Common issue: Table has a title in first row with 1 column, but data rows have 6 columns.
 * 
 * Pattern detected:
 * | Title Row |                           <- 1 column (this should be a caption)
 * | :--- | :--- | :--- | :--- | :--- |    <- separator with N columns
 * | Header1 | Header2 | ... |             <- N columns (should be actual header)
 * | Data1 | Data2 | ... |                 <- N columns
 */
export function fixMarkdownTables(markdown: string): string {
  if (!markdown) return markdown;

  // Split into lines for processing
  const lines = markdown.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmedLine = line.trim();
    
    // Check if this looks like a potential table row (starts and ends with |)
    if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) {
      const headerCols = countTableColumns(line);
      const nextLine = lines[i + 1];
      
      // Check if next line is a separator row
      if (nextLine && isTableSeparator(nextLine)) {
        const separatorCols = countTableColumns(nextLine);
        
        // Malformed table: header has 1 column but separator has more
        if (headerCols === 1 && separatorCols > 1) {
          // Extract title from the single-column header
          const title = extractTableTitle(line);
          
          // Check if the row after separator looks like an actual header (has more than 1 column)
          const actualHeaderLine = lines[i + 2];
          const actualHeaderCols = countTableColumns(actualHeaderLine);
          if (actualHeaderLine && actualHeaderCols > 1) {
            // Output title as bold text above the table
            if (title) {
              result.push('');
              result.push(`**${title}**`);
              result.push('');
            }
            
            // Output: actual header -> generate correct separator -> data rows
            result.push(actualHeaderLine);  // The actual header
            // Generate a separator with the correct number of columns
            const correctSeparator = '| ' + Array(actualHeaderCols).fill(':---').join(' | ') + ' |';
            result.push(correctSeparator);  // The corrected separator
            
            // Skip past the malformed header, separator, and actual header (which we already output)
            i += 3;
            
            // Continue adding remaining table rows
            while (i < lines.length) {
              const currentLine = lines[i];
              const currentTrimmed = currentLine.trim();
              
              // Keep adding table rows
              if (currentTrimmed.startsWith('|') && currentTrimmed.endsWith('|') && !isTableSeparator(currentLine)) {
                result.push(currentLine);
                i++;
              } else {
                // End of table - break but don't increment (handle normally)
                break;
              }
            }
            continue;
          }
        }
      }
    }
    
    result.push(line);
    i++;
  }

  return result.join('\n');
}

function extractTableTitle(line: string): string {
  // Remove leading/trailing pipes and whitespace
  let title = line.trim();
  if (title.startsWith('|')) title = title.slice(1);
  if (title.endsWith('|')) title = title.slice(0, -1);
  title = title.trim();
  
  // Remove markdown bold markers
  title = title.replace(/^\*\*/, '').replace(/\*\*$/, '');
  title = title.replace(/^\*\*/, '').replace(/\*\*$/, ''); // Double in case of nested
  
  return title.trim();
}

function countTableColumns(line: string): number {
  if (!line) return 0;
  const trimmed = line.trim();
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return 0;
  
  // Count the number of | characters minus 1 (since table rows start and end with |)
  const pipes = (trimmed.match(/\|/g) || []).length;
  return Math.max(0, pipes - 1);
}

function isTableSeparator(line: string): boolean {
  if (!line) return false;
  const trimmed = line.trim();
  // Table separator: starts with |, contains only |, -, :, and spaces
  if (!trimmed.startsWith('|') || !trimmed.endsWith('|')) return false;
  
  // Check if it's a separator pattern (contains dashes between pipes)
  const content = trimmed.slice(1, -1); // Remove outer pipes
  const cells = content.split('|');
  
  // Each cell should match the separator pattern: optional colons around dashes
  return cells.every(cell => /^\s*:?-+:?\s*$/.test(cell));
}
