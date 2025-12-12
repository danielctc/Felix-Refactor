/**
 * Adoption Curves Processing
 * Handles processing of AdoptionCurves component data from content
 */

export function processAdoptionCurvesData(content: any): any {
  if (!content) return content;
  
  console.log('[AdoptionCurves] Processing content for adoption data...');
  
  const processChildren = (children: any[]): any[] => {
    const processed: any[] = [];
    
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      
      // Check if this is a TextContent with AdoptionCurves data or placeholder
      if (child.component === 'TextContent' && child.props?.textMarkdown) {
        const text = child.props.textMarkdown;
        
        // Check for placeholder AND try to extract JSON from same or next node
        if (text.includes('{{CHART_PLACEHOLDER:Custom:AdoptionCurves') || text.includes('{{CHART_PLACEHOLDER:AdoptionCurves:')) {
          console.log('[AdoptionCurves] Found placeholder, looking for JSON data...');
          
          let jsonData = null;
          
          // Strategy 1: Check if JSON is in the same TextContent (after placeholder)
          const afterPlaceholder = text.split(/\{\{CHART_PLACEHOLDER:[^}]+\}\}/)[1];
          if (afterPlaceholder?.includes('"analysis"') || afterPlaceholder?.includes('"technology"')) {
            try {
              const jsonMatch = afterPlaceholder.match(/\{[\s\S]*?"analysis"[\s\S]*?\}/);
              if (jsonMatch) {
                jsonData = JSON.parse(jsonMatch[0]);
                console.log('[AdoptionCurves] ✅ Found JSON in same node as placeholder');
              }
            } catch (e) {
              console.warn('[AdoptionCurves] Failed to parse JSON from same node');
            }
          }
          
          // Strategy 2: Check next sibling for JSON
          if (!jsonData && i + 1 < children.length) {
            const nextChild = children[i + 1];
            if (nextChild.component === 'TextContent' && nextChild.props?.textMarkdown) {
              const nextText = nextChild.props.textMarkdown;
              if (nextText.includes('"analysis"') || nextText.includes('"technology"')) {
                try {
                  const jsonMatch = nextText.match(/\{[\s\S]*?"analysis"[\s\S]*?\}/);
                  if (jsonMatch) {
                    jsonData = JSON.parse(jsonMatch[0]);
                    console.log('[AdoptionCurves] ✅ Found JSON in next sibling');
                    i++; // Skip next node since we consumed it
                  }
                } catch (e) {
                  console.warn('[AdoptionCurves] Failed to parse JSON from next node');
                }
              }
            }
          }
          
          // If we found valid JSON, replace placeholder with component
          if (jsonData?.analysis?.technology || jsonData?.technology) {
            console.log('[AdoptionCurves] ✅ Replacing placeholder with AdoptionCurves component');
            processed.push({
              component: 'AdoptionCurves',
              props: jsonData
            });
            continue;
          } else {
            console.warn('[AdoptionCurves] ❌ No valid JSON found, keeping placeholder for manual review');
            processed.push(child);
            continue;
          }
        }
        
        // Look for AdoptionCurves JSON payload (various formats)
        const hasAdoptionData = 
          text.includes('AdoptionCurves payload') ||
          text.includes('"analysis":') ||
          text.includes('"technology":') ||
          (text.includes('{') && text.includes('stages') && text.includes('current_stage'));
        
        if (hasAdoptionData) {
          console.log('[AdoptionCurves] Found potential adoption data in TextContent');
          try {
            let jsonData;
            
            // Strategy 1: Extract from markdown code fence
            const jsonMatch = text.match(/```(?:json)?\s*\n([\s\S]*?)\n```/);
            if (jsonMatch) {
              console.log('[AdoptionCurves] Extracting from markdown code fence');
              jsonData = JSON.parse(jsonMatch[1]);
            } else if (text.trim().startsWith('{')) {
              // Strategy 2: Try to parse the entire text as JSON (for raw JSON)
              console.log('[AdoptionCurves] Attempting to parse as raw JSON');
              jsonData = JSON.parse(text.trim());
            } else {
              // Strategy 3: Extract JSON from mixed text
              const jsonExtract = text.match(/\{[\s\S]*"analysis"[\s\S]*\}/);
              if (jsonExtract) {
                console.log('[AdoptionCurves] Extracting JSON from mixed text');
                jsonData = JSON.parse(jsonExtract[0]);
              }
            }
            
            if (!jsonData) {
              console.warn('[AdoptionCurves] Could not extract JSON data');
              processed.push(child);
              continue;
            }
            
            // Validate structure - support both direct and nested formats
            const hasValidStructure = 
              (jsonData.analysis && jsonData.analysis.technology) || // Standard format
              (jsonData.technology && jsonData.stages); // Direct format
            
            if (hasValidStructure) {
              console.log('[AdoptionCurves] ✅ Valid structure found, converting to component');
              
              // Replace TextContent with AdoptionCurves component
              processed.push({
                component: 'AdoptionCurves',
                props: jsonData
              });
              continue;
            } else {
              console.warn('[AdoptionCurves] Invalid structure:', Object.keys(jsonData));
            }
          } catch (e) {
            console.warn('[AdoptionCurves] Failed to parse JSON:', (e as Error).message);
          }
        }
      }
      
      // Recursively process children
      if (child.props?.children && Array.isArray(child.props.children)) {
        processed.push({
          ...child,
          props: {
            ...child.props,
            children: processChildren(child.props.children)
          }
        });
      } else {
        processed.push(child);
      }
    }
    
    return processed;
  };
  
  // Handle nested component structure
  const actualContent = content.component || content;
  
  if (actualContent.component === 'Card' && Array.isArray(actualContent.props?.children)) {
    const processedChildren = processChildren(actualContent.props.children);
    
    if (content.component) {
      return {
        component: {
          ...actualContent,
          props: {
            ...actualContent.props,
            children: processedChildren
          }
        }
      };
    }
    
    return {
      ...actualContent,
      props: {
        ...actualContent.props,
        children: processedChildren
      }
    };
  }
  
  return content;
}
