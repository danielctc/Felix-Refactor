// Safely evaluate render conditions like "show-timeline === true"
export function evaluateCondition(
  condition: string | undefined,
  formData: Record<string, any>
): boolean {
  if (!condition) return true;
  
  try {
    // Parse simple boolean expressions
    // "show-timeline === true" → formData['show-timeline'] === true
    // "include-assessment === true" → formData['include-assessment'] === true
    const match = condition.match(/^(\S+)\s*(===|!==|>|<|>=|<=)\s*(.+)$/);
    if (!match) return true;
    
    const [, fieldId, operator, valueStr] = match;
    const fieldValue = formData[fieldId];
    const targetValue = valueStr === 'true' ? true : 
                       valueStr === 'false' ? false :
                       valueStr === 'null' ? null :
                       Number(valueStr) || valueStr.replace(/['"]/g, '');
    
    switch (operator) {
      case '===': return fieldValue === targetValue;
      case '!==': return fieldValue !== targetValue;
      case '>': return Number(fieldValue) > Number(targetValue);
      case '<': return Number(fieldValue) < Number(targetValue);
      case '>=': return Number(fieldValue) >= Number(targetValue);
      case '<=': return Number(fieldValue) <= Number(targetValue);
      default: return true;
    }
  } catch (e) {
    console.error('Error evaluating condition:', condition, e);
    return true;
  }
}
