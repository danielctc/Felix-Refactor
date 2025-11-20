/**
 * Generates realistic test data based on wizard form schema
 */
export function generateTestData(formSchema: any, wizardName: string): Record<string, any> {
  const data: Record<string, any> = {};
  
  if (!formSchema?.sections) {
    return data;
  }

  formSchema.sections.forEach((section: any) => {
    if (!section.fields) return;

    section.fields.forEach((field: any) => {
      const fieldId = field.id;
      
      switch (field.type) {
        case 'text':
          data[fieldId] = generateTextValue(field, wizardName);
          break;
          
        case 'textarea':
          data[fieldId] = generateTextareaValue(field, wizardName);
          break;
          
        case 'select':
          data[fieldId] = field.options?.[0]?.value || '';
          break;
          
        case 'multiselect':
        case 'checkbox':
          const checkboxValues = field.options?.slice(0, 2).map((o: any) => o.value) || [];
          data[fieldId] = checkboxValues;
          break;
          
        case 'radio':
          data[fieldId] = field.options?.[0]?.value || '';
          break;
          
        case 'number':
          data[fieldId] = field.min || 100;
          break;
          
        case 'date':
          data[fieldId] = new Date().toISOString().split('T')[0];
          break;
          
        case 'switch':
        case 'toggle':
          data[fieldId] = true;
          break;
          
        default:
          data[fieldId] = `Test ${field.label || fieldId}`;
      }
    });
  });
  
  return data;
}

function generateTextValue(field: any, wizardName: string): string {
  const label = field.label?.toLowerCase() || '';
  
  if (label.includes('technology') || label.includes('tool')) {
    return 'React';
  }
  if (label.includes('vendor') || label.includes('company')) {
    return 'Acme Corporation';
  }
  if (label.includes('practice') || label.includes('methodology')) {
    return 'Agile Development';
  }
  if (label.includes('name')) {
    return `Test ${wizardName}`;
  }
  
  return `Test ${field.label || 'Value'}`;
}

function generateTextareaValue(field: any, wizardName: string): string {
  const label = field.label?.toLowerCase() || '';
  
  if (label.includes('description')) {
    return `This is a comprehensive test description for ${wizardName}. It includes multiple sentences to provide adequate context for report generation and validation purposes.`;
  }
  if (label.includes('requirement') || label.includes('objective')) {
    return 'Test objective: Validate automated report generation with realistic data inputs and ensure all sections render correctly.';
  }
  if (label.includes('context') || label.includes('background')) {
    return 'Test context: This is an automated test run to verify wizard functionality and report generation capabilities.';
  }
  
  return `Test ${field.label || 'description'} with detailed information for comprehensive testing.`;
}

/**
 * Generates test data for specific wizard types with domain-specific values
 */
export function generateWizardSpecificData(wizardSlug: string): Partial<Record<string, any>> {
  const specificData: Record<string, Partial<Record<string, any>>> = {
    'comparison-report': {
      technologies: ['React', 'Vue', 'Angular'],
      criteria: ['Performance', 'Learning Curve', 'Community Support'],
    },
    'vendor-assessment-comprehensive': {
      vendorName: 'Test Vendor Inc.',
      industry: 'Technology',
      assessmentAreas: ['Technical Capability', 'Financial Stability'],
    },
    'technology-evaluation': {
      technologyName: 'Kubernetes',
      evaluationContext: 'Container Orchestration',
    },
    'practice-assessment': {
      practiceName: 'DevOps',
      maturityLevel: 'Intermediate',
    },
  };

  return specificData[wizardSlug] || {};
}
