/**
 * Chart helper functions
 * Utilities for chart counting, validation, placeholder handling, and merging
 */

// Helper: Count V2 chart components in content
export function countV2Charts(obj: any): number {
  if (!obj || typeof obj !== 'object') return 0;
  
  const chartComponents = ['RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2', 'AreaChartV2'];
  let count = 0;
  
  if (obj.component && chartComponents.includes(obj.component)) {
    count++;
  }
  
  if (Array.isArray(obj)) {
    for (const item of obj) {
      count += countV2Charts(item);
    }
  } else {
    for (const value of Object.values(obj)) {
      count += countV2Charts(value);
    }
  }
  
  return count;
}

// Helper: Count placeholder text in content
export function countPlaceholders(obj: any): number {
  if (!obj || typeof obj !== 'object') return 0;
  
  if (typeof obj === 'string') {
    const matches = obj.match(/\{\{CHART_PLACEHOLDER:[^}]+\}\}/g);
    return matches ? matches.length : 0;
  }
  
  let count = 0;
  
  if (Array.isArray(obj)) {
    for (const item of obj) {
      count += countPlaceholders(item);
    }
  } else {
    for (const value of Object.values(obj)) {
      count += countPlaceholders(value);
    }
  }
  
  return count;
}

export function validateChartGeneration(content: any): boolean {
  if (!content) return false;
  
  const chartComponents = ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'];
  
  const findCharts = (obj: any): number => {
    if (!obj || typeof obj !== 'object') return 0;
    
    let count = 0;
    
    if (obj.component && chartComponents.includes(obj.component)) {
      count++;
    }
    
    if (Array.isArray(obj)) {
      for (const item of obj) {
        count += findCharts(item);
      }
    } else {
      for (const key in obj) {
        count += findCharts(obj[key]);
      }
    }
    
    return count;
  };
  
  const chartCount = findCharts(content);
  console.log(`Chart validation: found ${chartCount} chart components`);
  
  // Require at least 5 charts for validation to pass
  return chartCount >= 5;
}

// Helper: Extract all placeholders from any object structure
export function findAllPlaceholders(obj: any, path: string[] = []): Array<{ placeholder: string; type: string; title: string; path: string[] }> {
  const placeholders: Array<{ placeholder: string; type: string; title: string; path: string[] }> = [];
  const placeholderRegex = /\{\{CHART_PLACEHOLDER:([^:]+):([^}]+)\}\}/g;
  
  if (!obj || typeof obj !== 'object') {
    if (typeof obj === 'string') {
      let match;
      while ((match = placeholderRegex.exec(obj)) !== null) {
        placeholders.push({
          placeholder: match[0],
          type: match[1].trim(),
          title: match[2].trim(),
          path: [...path]
        });
      }
    }
    return placeholders;
  }
  
  if (Array.isArray(obj)) {
    obj.forEach((item, index) => {
      placeholders.push(...findAllPlaceholders(item, [...path, `[${index}]`]));
    });
    return placeholders;
  }
  
  // Scan all properties
  for (const [key, value] of Object.entries(obj)) {
    placeholders.push(...findAllPlaceholders(value, [...path, key]));
  }
  
  return placeholders;
}

// Helper: Normalize chart type names
export function normalizeChartType(type: string): string {
  if (!type) return '';
  
  // More aggressive normalization to handle V2 variants
  const normalized = type.toLowerCase()
    .replace(/chartv2$/i, '')  // Remove V2 suffix first: RadarChartV2 -> Radar
    .replace(/chart$/i, '')    // Then remove Chart: Radar
    .trim();
    
  // Map common variants to canonical forms
  const typeMap: Record<string, string> = {
    'radar': 'radar',
    'bar': 'bar',
    'line': 'line',
    'pie': 'pie',
    'area': 'area',
    'scatter': 'scatter',
  };
  
  return typeMap[normalized] || normalized;
}

// Helper: Extract keywords from title
export function extractKeywords(title: string): string[] {
  return title.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2);
}

// Helper: Match chart to placeholder with scoring
export function matchChartToPlaceholder(
  placeholder: { type: string; title: string },
  chart: any
): number {
  let score = 0;
  
  // Extract chart info - handle Card wrapper
  let chartType = chart.component || chart.type || '';
  let chartTitle = chart.props?.title || chart.title || '';
  
  // If it's a Card, look inside for the actual chart
  if (chartType === 'Card' && chart.props?.children) {
    const children = Array.isArray(chart.props.children) ? chart.props.children : [chart.props.children];
    
    // Find Header for title
    const header = children.find((c: any) => c.component === 'Header');
    if (header?.props?.title) {
      chartTitle = header.props.title;
    }
    
    // Find actual chart component
    const chartChild = children.find((c: any) => 
      ['RadarChart', 'BarChart', 'LineChart', 'PieChart', 'AreaChart', 'RadarChartV2', 'BarChartV2', 'LineChartV2', 'PieChartV2'].includes(c.component)
    );
    if (chartChild) {
      chartType = chartChild.component;
    }
  }
  
  console.log(`[Build] Matching placeholder "${placeholder.type}:${placeholder.title}" to chart "${chartType}:${chartTitle}"`);
  
  // Type matching - Give 70 points for exact or family match (radar = radarv2)
  const normalizedPlaceholderType = normalizeChartType(placeholder.type);
  const normalizedChartType = normalizeChartType(chartType);
  
  if (normalizedPlaceholderType && normalizedChartType && 
      normalizedPlaceholderType === normalizedChartType) {
    score += 70;
    console.log(`[Build]   Type match: +70 (${placeholder.type} = ${chartType})`);
  }
  
  // Title exact match (60 points)
  if (chartTitle.toLowerCase() === placeholder.title.toLowerCase()) {
    score += 60;
    console.log(`[Build]   Exact title match: +60`);
    return score; // Perfect match (130 total)
  }
  
  // Title fuzzy match with keyword overlap (up to 50 points, increased from 40)
  const placeholderKeywords = extractKeywords(placeholder.title);
  const chartKeywords = extractKeywords(chartTitle);
  
  if (placeholderKeywords.length > 0 && chartKeywords.length > 0) {
    const commonKeywords = placeholderKeywords.filter(k => chartKeywords.includes(k));
    const overlapRatio = commonKeywords.length / Math.max(placeholderKeywords.length, chartKeywords.length);
    const keywordScore = Math.floor(overlapRatio * 50);
    score += keywordScore;
    console.log(`[Build]   Keyword overlap: +${keywordScore} (${commonKeywords.length}/${placeholderKeywords.length} keywords: ${commonKeywords.join(', ')})`);
  } else if (placeholderKeywords.length === 0 || chartKeywords.length === 0) {
    // Give partial credit if one side has no keywords (15 points)
    score += 15;
    console.log(`[Build]   Partial credit (missing keywords): +15`);
  }
  
  console.log(`[Build]   Final score: ${score}`);
  return score;
}

function insertChartsLegacyMode(actualContent: any, charts: any[], explanations: Map<string, string>, originalContent: any): any {
  // Insert charts evenly distributed throughout the content for legacy reports without placeholders
  if (actualContent.component === 'Card' && Array.isArray(actualContent.props?.children)) {
    const children = actualContent.props.children;
    const result: any[] = [];
    
    let chartIndex = 0;
    
    for (let i = 0; i < children.length; i++) {
      result.push(children[i]);
      
      // After every 2-3 content blocks, insert a chart with explanation
      if (i > 0 && i % 2 === 0 && chartIndex < charts.length) {
        const chartId = `chart-${chartIndex}`;
        const explanation = explanations.get(chartId);
        
        // Add intro text with explanation or simple intro
        if (explanation) {
          result.push({
            component: 'TextContent',
            props: { 
              textMarkdown: explanation,
              className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
            }
          });
        } else {
          result.push({
            component: 'TextContent',
            props: { 
              textMarkdown: 'The following visualization provides additional context:',
              className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
            }
          });
        }
        
        result.push(charts[chartIndex]);
        chartIndex++;
      }
    }
    
    // Append any remaining charts at the end
    while (chartIndex < charts.length) {
      const chartId = `chart-${chartIndex}`;
      const explanation = explanations.get(chartId);
      
      if (explanation) {
        result.push({
          component: 'TextContent',
          props: { 
            textMarkdown: explanation,
            className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
          }
        });
      } else {
        result.push({
          component: 'TextContent',
          props: { 
            textMarkdown: 'Additional supporting data visualization:',
            className: 'text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border mb-4'
          }
        });
      }
      
      result.push(charts[chartIndex]);
      chartIndex++;
    }
    
    // Return with correct structure
    if (originalContent.component) {
      return {
        component: {
          ...actualContent,
          props: {
            ...actualContent.props,
            children: result
          }
        }
      };
    }
    
    return {
      ...actualContent,
      props: {
        ...actualContent.props,
        children: result
      }
    };
  }
  
  return originalContent;
}

export function mergeContentAndCharts(content: any, charts: any[], explanations: Map<string, string>): any {
  if (!content || charts.length === 0) return content;

  // Handle nested component structure (content.component.component)
  const actualContent = content.component || content;
  
  // Find all placeholders in the content
  const foundPlaceholders = findAllPlaceholders(actualContent);
  
  console.log(`[Build] Chart Merge Summary:`);
  console.log(`[Build] - Found ${foundPlaceholders.length} placeholders`);
  console.log(`[Build] - Available charts: ${charts.length}`);
  
  if (foundPlaceholders.length === 0) {
    console.log('[Build] No placeholders found - using legacy chart insertion mode');
    return insertChartsLegacyMode(actualContent, charts, explanations, content);
  }
  
  // Log found placeholders
  foundPlaceholders.forEach((p, i) => {
    console.log(`[Build] Placeholder ${i + 1}: ${p.type} - "${p.title}" at ${p.path.join('.')}`);
  });
  
  // Log available charts
  charts.forEach((c, i) => {
    const chartType = c.component || c.type || 'Unknown';
    const chartTitle = c.props?.title || c.title || 'Untitled';
    console.log(`[Build] Chart ${i + 1}: ${chartType} - "${chartTitle}"`);
  });
  
  // Match placeholders to charts using smart scoring
  const usedCharts = new Set<number>();
  const replacements = new Map<string, any>(); // placeholder text -> chart component
  
  foundPlaceholders.forEach((placeholder) => {
    let bestMatch = -1;
    let bestScore = 0;
    
    charts.forEach((chart, chartIndex) => {
      if (usedCharts.has(chartIndex)) return;
      
      const score = matchChartToPlaceholder(placeholder, chart);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = chartIndex;
      }
    });
    
    // Lowered threshold to accept type match alone (70 points)
    const hasTypeMatch = bestScore >= 70; // Type match is sufficient
    const meetsThreshold = bestScore >= 70; // Accept any match with type alignment
    
    if (bestMatch >= 0 && hasTypeMatch && meetsThreshold) {
      usedCharts.add(bestMatch);
      replacements.set(placeholder.placeholder, charts[bestMatch]);
      console.log(`[Build] ✓ Matched "${placeholder.title}" to chart ${bestMatch + 1} (score: ${bestScore})`);
    } else {
      console.warn(`[Build] ✗ No match for placeholder "${placeholder.title}" (best score: ${bestScore}, needs: 70+ for type match)`);
      
      // Log this as a generation failure for metrics
      console.error(`[Build] CHART_GENERATION_FAILURE: Could not match placeholder "${placeholder.type}:${placeholder.title}"`);
    }
  });
  
  console.log(`[Build] Successfully matched ${replacements.size}/${foundPlaceholders.length} placeholders`);
  
  // Walk the content tree and replace placeholders with matched charts
  function replacePlaceholdersInContent(obj: any): any {
    if (!obj || typeof obj !== 'object') {
      if (typeof obj === 'string') {
        // Replace any matched placeholders in this string
        let result = obj;
        replacements.forEach((chart, placeholder) => {
          if (result.includes(placeholder)) {
            result = result.replace(placeholder, '');
          }
        });
        return result.trim() || obj; // Keep original if empty after replacement
      }
      return obj;
    }
    
    if (Array.isArray(obj)) {
      const result: any[] = [];
      obj.forEach(item => {
        const processed = replacePlaceholdersInContent(item);
        // Flatten arrays (when TextContent is split into multiple components)
        if (Array.isArray(processed)) {
          result.push(...processed);
        } else {
          result.push(processed);
        }
      });
      return result;
    }
    
    // Check for any string property that contains placeholders
    const result: any = { ...obj };
    
    // Special handling for TextContent with placeholders
    if (obj.component === 'TextContent' && obj.props?.textMarkdown) {
      const text = obj.props.textMarkdown;
      const placeholderRegex = /\{\{CHART_PLACEHOLDER:[^:]+:[^}]+\}\}/g;
      
      if (placeholderRegex.test(text)) {
        // Split text by placeholders and insert charts
        const parts = text.split(placeholderRegex);
        const matches = text.match(placeholderRegex) || [];
        const children: any[] = [];
        
        for (let i = 0; i < parts.length; i++) {
          // Add text before placeholder
          if (parts[i].trim()) {
            children.push({
              component: 'TextContent',
              props: { textMarkdown: parts[i] }
            });
          }
          
          // Add matched chart if available
          if (i < matches.length && replacements.has(matches[i])) {
            const chart = replacements.get(matches[i]);
            children.push(chart);
          }
        }
        
        return children.length > 1 ? children : (children[0] || obj);
      }
    }
    
    // Recursively process all properties
    if (obj.props) {
      result.props = { ...obj.props };
      if (obj.props.children) {
        result.props.children = replacePlaceholdersInContent(obj.props.children);
      }
      
      // Process other string properties
      for (const [key, value] of Object.entries(obj.props)) {
        if (key !== 'children') {
          result.props[key] = replacePlaceholdersInContent(value);
        }
      }
    }
    
    return result;
  }
  
  // Process the content
  let processedContent = replacePlaceholdersInContent(actualContent);
  
  // Flatten any nested arrays that resulted from TextContent splitting
  function flattenChildren(obj: any): any {
    if (!obj || typeof obj !== 'object') return obj;
    
    if (Array.isArray(obj)) {
      const flattened: any[] = [];
      obj.forEach(item => {
        const processed = flattenChildren(item);
        if (Array.isArray(processed)) {
          flattened.push(...processed);
        } else {
          flattened.push(processed);
        }
      });
      return flattened;
    }
    
    const result = { ...obj };
    if (obj.props?.children) {
      result.props = { ...obj.props, children: flattenChildren(obj.props.children) };
    }
    
    return result;
  }
  
  processedContent = flattenChildren(processedContent);
  
  // Append any unused charts at the end
  const unusedCharts = charts.filter((_, index) => !usedCharts.has(index));
  
  if (unusedCharts.length > 0) {
    console.log(`[Build] Appending ${unusedCharts.length} unmatched charts at the end`);
    
    if (processedContent.component === 'Card' && processedContent.props?.children) {
      const children = Array.isArray(processedContent.props.children) 
        ? processedContent.props.children 
        : [processedContent.props.children];
      
      processedContent = {
        ...processedContent,
        props: {
          ...processedContent.props,
          children: [...children, ...unusedCharts]
        }
      };
    } else if (Array.isArray(processedContent)) {
      processedContent = [...processedContent, ...unusedCharts];
    }
  }
  
  // Return with correct structure
  if (content.component) {
    return { component: processedContent };
  }
  
  return processedContent;
}
