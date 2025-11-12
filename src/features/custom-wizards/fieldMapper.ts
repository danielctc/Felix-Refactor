// Map form data to component props based on field_mapping
export function mapFieldsToProps(
  fieldMapping: Record<string, any>,
  formData: Record<string, any>
): Record<string, any> {
  const props: Record<string, any> = {};
  
  for (const [propKey, fieldRef] of Object.entries(fieldMapping)) {
    if (typeof fieldRef === 'string') {
      // Simple mapping: "currency" → formData['currency']
      props[propKey] = formData[fieldRef];
    } else if (Array.isArray(fieldRef)) {
      // Array mapping for skills-radar: [{ name, fieldId }]
      props[propKey] = fieldRef.map(item => ({
        name: item.name,
        score: formData[item.fieldId] || 0
      }));
    } else if (typeof fieldRef === 'object') {
      // Nested mapping
      props[propKey] = mapFieldsToProps(fieldRef, formData);
    }
  }
  
  return props;
}
