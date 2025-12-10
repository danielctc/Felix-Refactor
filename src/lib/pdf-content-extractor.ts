/**
 * PDF Content Extractor
 * Extracts structured content from Thesys JSON for PDF generation
 */

interface ThesysComponent {
  component: string;
  props?: Record<string, any>;
}

export interface ExtractedPdfContent {
  title: string;
  subtitle?: string;
  executiveSummary: {
    intro: string;
    points: string[];
  };
  miniCards: Array<{
    title: string;
    subtitle: string;
    metricLabel: string;
    metricValue: string;
  }>;
  keyFindings: Array<{
    title: string;
    description: string;
  }>;
  recommendations: Array<{
    title: string;
    description: string;
  }>;
  comparisonTable: Array<{
    dimension: string;
    col1: string;
    col2: string;
  }>;
  sections: Array<{
    title: string;
    content: string[];
  }>;
}

/**
 * Sanitize text for PDF rendering
 */
function sanitizeText(text: string): string {
  if (!text) return '';
  return text
    .replace(/→/g, ' > ')
    .replace(/←/g, ' < ')
    .replace(/•/g, '* ')
    .replace(/…/g, '...')
    .replace(/"/g, '"')
    .replace(/"/g, '"')
    .replace(/'/g, "'")
    .replace(/'/g, "'")
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/™/g, '(TM)')
    .replace(/®/g, '(R)')
    .replace(/©/g, '(C)')
    .replace(/\*\*/g, '') // Remove markdown bold
    .replace(/\*/g, '')   // Remove markdown italic
    .replace(/#{1,6}\s*/g, '') // Remove markdown headers
    .trim();
}

/**
 * Extract text content from markdown
 */
function extractMarkdownText(markdown: string): string[] {
  if (!markdown) return [];
  
  // Split by newlines and filter out empty lines and headers
  const lines = markdown
    .split(/\n+/)
    .map(line => sanitizeText(line))
    .filter(line => line.length > 0 && !line.startsWith('#'));
  
  return lines;
}

/**
 * Recursively find components of a specific type
 */
function findComponents(node: any, componentType: string | string[]): any[] {
  const types = Array.isArray(componentType) ? componentType : [componentType];
  const results: any[] = [];
  
  function traverse(n: any) {
    if (!n) return;
    
    if (Array.isArray(n)) {
      n.forEach(traverse);
      return;
    }
    
    if (typeof n !== 'object') return;
    
    if (types.includes(n.component)) {
      results.push(n);
    }
    
    if (n.props?.children) {
      traverse(n.props.children);
    }
  }
  
  traverse(node);
  return results;
}

/**
 * Extract all text from a component tree
 */
function extractAllText(node: any): string {
  const textParts: string[] = [];
  
  function traverse(n: any) {
    if (!n) return;
    
    if (typeof n === 'string') {
      textParts.push(n);
      return;
    }
    
    if (Array.isArray(n)) {
      n.forEach(traverse);
      return;
    }
    
    if (typeof n !== 'object') return;
    
    // Extract text from TextContent
    if (n.component === 'TextContent' && n.props?.textMarkdown) {
      textParts.push(n.props.textMarkdown);
    }
    
    // Extract from children
    if (n.props?.children) {
      traverse(n.props.children);
    }
  }
  
  traverse(node);
  return textParts.join('\n');
}

/**
 * Extract content from Thesys JSON for PDF generation
 */
export function extractContentFromReportJSON(reportContent: any): ExtractedPdfContent {
  const result: ExtractedPdfContent = {
    title: 'Report',
    subtitle: undefined,
    executiveSummary: { intro: '', points: [] },
    miniCards: [],
    keyFindings: [],
    recommendations: [],
    comparisonTable: [],
    sections: [],
  };
  
  if (!reportContent) {
    console.warn('[PDF Extractor] No report content provided');
    return result;
  }
  
  // Handle both direct component and wrapped format
  const rootComponent = reportContent.component ? reportContent : reportContent;
  
  console.log('[PDF Extractor] Extracting from root component:', rootComponent?.component);
  
  // Extract Header/Title
  const headers = findComponents(rootComponent, ['Header', 'InlineHeader']);
  if (headers.length > 0) {
    const header = headers[0];
    result.title = sanitizeText(header.props?.title || header.props?.label || 'Report');
    result.subtitle = sanitizeText(header.props?.subtitle || header.props?.description || '');
  }
  
  // Extract MiniCards
  const miniCardBlocks = findComponents(rootComponent, ['MiniCardBlock', 'MiniCard']);
  miniCardBlocks.forEach(block => {
    if (block.component === 'MiniCardBlock' && block.props?.cards) {
      block.props.cards.forEach((card: any) => {
        result.miniCards.push({
          title: sanitizeText(card.label || card.title || ''),
          subtitle: sanitizeText(card.sublabel || card.subtitle || ''),
          metricLabel: sanitizeText(card.metricLabel || ''),
          metricValue: sanitizeText(card.value || card.metricValue || ''),
        });
      });
    } else if (block.component === 'MiniCard') {
      result.miniCards.push({
        title: sanitizeText(block.props?.label || block.props?.title || ''),
        subtitle: sanitizeText(block.props?.sublabel || block.props?.subtitle || ''),
        metricLabel: sanitizeText(block.props?.metricLabel || ''),
        metricValue: sanitizeText(block.props?.value || block.props?.metricValue || ''),
      });
    }
  });
  
  // Extract TextContent sections
  const textContents = findComponents(rootComponent, 'TextContent');
  const allTextContent: string[] = [];
  
  textContents.forEach(tc => {
    if (tc.props?.textMarkdown) {
      const text = tc.props.textMarkdown;
      
      // Check if this is executive summary
      if (text.toLowerCase().includes('executive summary') || 
          text.toLowerCase().includes('overview') ||
          text.toLowerCase().includes('introduction')) {
        const lines = extractMarkdownText(text);
        if (lines.length > 0) {
          result.executiveSummary.intro = lines[0];
          result.executiveSummary.points.push(...lines.slice(1).filter(l => l.length > 20));
        }
      }
      
      // Check for findings
      if (text.toLowerCase().includes('finding') || 
          text.toLowerCase().includes('insight') ||
          text.toLowerCase().includes('analysis')) {
        const lines = extractMarkdownText(text);
        lines.forEach(line => {
          if (line.length > 30) {
            result.keyFindings.push({
              title: line.substring(0, 80) + (line.length > 80 ? '...' : ''),
              description: line,
            });
          }
        });
      }
      
      // Check for recommendations
      if (text.toLowerCase().includes('recommend') || 
          text.toLowerCase().includes('action') ||
          text.toLowerCase().includes('next step')) {
        const lines = extractMarkdownText(text);
        lines.forEach(line => {
          if (line.length > 30) {
            result.recommendations.push({
              title: line.substring(0, 80) + (line.length > 80 ? '...' : ''),
              description: line,
            });
          }
        });
      }
      
      // Add to general content
      allTextContent.push(...extractMarkdownText(text));
    }
  });
  
  // If no structured content found, use all text as summary points
  if (result.executiveSummary.points.length === 0 && allTextContent.length > 0) {
    result.executiveSummary.intro = allTextContent[0] || '';
    result.executiveSummary.points = allTextContent.slice(1, 10).filter(t => t.length > 20);
  }
  
  // Extract List components
  const lists = findComponents(rootComponent, ['List', 'ListBlock']);
  lists.forEach(list => {
    if (list.props?.items) {
      list.props.items.forEach((item: any) => {
        const text = typeof item === 'string' ? item : (item.label || item.title || '');
        if (text && result.executiveSummary.points.length < 15) {
          result.executiveSummary.points.push(sanitizeText(text));
        }
      });
    }
  });
  
  // Extract Tables for comparison
  const tables = findComponents(rootComponent, 'Table');
  tables.forEach(table => {
    if (table.props?.rows) {
      table.props.rows.forEach((row: any) => {
        if (Array.isArray(row) && row.length >= 2) {
          result.comparisonTable.push({
            dimension: sanitizeText(row[0] || ''),
            col1: sanitizeText(row[1] || ''),
            col2: row.length >= 3 ? sanitizeText(row[2] || '') : '',
          });
        }
      });
    }
  });
  
  // Extract SectionBlocks for sections
  const sectionBlocks = findComponents(rootComponent, 'SectionBlock');
  sectionBlocks.forEach(section => {
    const sectionTitle = sanitizeText(section.props?.title || section.props?.label || '');
    const sectionContent = extractAllText(section);
    
    if (sectionTitle || sectionContent) {
      result.sections.push({
        title: sectionTitle,
        content: extractMarkdownText(sectionContent),
      });
    }
  });
  
  console.log('[PDF Extractor] Extracted:', {
    title: result.title,
    miniCards: result.miniCards.length,
    summaryPoints: result.executiveSummary.points.length,
    findings: result.keyFindings.length,
    recommendations: result.recommendations.length,
    sections: result.sections.length,
  });
  
  return result;
}
