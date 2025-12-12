/**
 * Customization instructions generator
 * Generates styling and layout instructions for reports
 */

/**
 * Generate customization instructions for the AI model
 */
export function generateCustomizationInstructions(customization: any): string {
  const typography = customization.typography || {};
  const layout = customization.layout || {};
  const components = customization.components || {};
  
  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ADVANCED CUSTOMIZATION SETTINGS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TYPOGRAPHY:
- Heading Font: ${typography.headingFont || 'Inter'}
- Body Font: ${typography.bodyFont || 'Inter'}
- Monospace Font: ${typography.monoFont || 'Fira Code'}
- Type Scale: ${typography.scale || 'medium'}
- Heading Weight: ${typography.headingWeight || 'semibold'}

LAYOUT:
- Density: ${layout.density || 'comfortable'}
- Column Count: ${layout.columnCount || 'auto'}
- Card Style: ${layout.cardStyle || 'minimal'}
- Max Width: ${layout.maxWidth || 'default'}

COMPONENT VISIBILITY:
- Mini Cards: ${components.showMiniCards !== false ? 'ENABLED' : 'DISABLED'}
- Accordions: ${components.showAccordions !== false ? 'ENABLED' : 'DISABLED'}
- Tables: ${components.showTables !== false ? 'ENABLED' : 'DISABLED'}
- Quotes: ${components.showQuotes !== false ? 'ENABLED' : 'DISABLED'}
- Badges: ${components.showBadges !== false ? 'ENABLED' : 'DISABLED'}

CRITICAL: Apply these settings throughout the entire report for consistent styling.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}

/**
 * Generate token budget optimization instructions
 */
export function generateTokenBudgetInstructions(
  themeMode: string,
  includedSections: string[],
  detailLevel: string,
  customization?: any
): string {
  const sectionCount = includedSections.length || 10;
  
  // Calculate target tokens based on detail level and maxDetailLevel override
  let baseTargetTokens = detailLevel === 'comprehensive' ? 8000 : detailLevel === 'balanced' ? 5000 : 3000;
  
  if (customization?.maxDetailLevel?.wordCount) {
    if (customization.maxDetailLevel.wordCount === 'maximum') {
      baseTargetTokens = 12000; // ~10,000 words
    } else if (customization.maxDetailLevel.wordCount === 'extended') {
      baseTargetTokens = 9000; // ~6,000 words
    }
  }
  
  const tokensPerSection = Math.floor(baseTargetTokens / sectionCount);
  const chartTokenBudget = Math.floor(tokensPerSection * 0.6); // 60% for charts
  const textTokenBudget = Math.floor(tokensPerSection * 0.4); // 40% for text

  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOKEN BUDGET OPTIMISATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Output Budget: ${baseTargetTokens} tokens (~${Math.floor(baseTargetTokens * 0.75)} words)
Sections: ${sectionCount}
Per Section: ${tokensPerSection} tokens

ALLOCATION PER SECTION:
- Charts/Visualisations: ${chartTokenBudget} tokens (60%) ← PRIORITY
- Text/Narrative: ${textTokenBudget} tokens (40%)

OPTIMISATION STRATEGY:
1. **Chart-First Approach**: Generate charts before writing text
2. **Compact Text**: Use bullet points, tables, and concise prose
3. **No Redundancy**: Don't repeat chart data in text
4. **Smart Truncation**: If approaching token limit, drop text before charts
5. **Empty Sections**: If no meaningful data, omit section entirely (empty sections waste tokens)

THEME MODE: ${themeMode}
- Use theme-appropriate color tokens from theme_hooks
- Ensure chart labels are readable in ${themeMode} mode
- Test with theme.${themeMode}.gridline for grid visibility

CRITICAL: Prioritize DATA DENSITY over word count. One well-designed chart > 10 paragraphs.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}
