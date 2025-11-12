import { COMPONENT_REGISTRY } from './componentRegistry';
import { evaluateCondition } from './conditionEvaluator';
import { mapFieldsToProps } from './fieldMapper';

interface WizardComponentRendererProps {
  components: Array<{
    component_id: string;
    field_mapping: Record<string, any>;
    render_condition?: string;
    display_order: number;
  }>;
  formData: Record<string, any>;
}

export function WizardComponentRenderer({ 
  components, 
  formData 
}: WizardComponentRendererProps) {
  // Sort by display_order
  const sorted = [...components].sort((a, b) => a.display_order - b.display_order);
  
  return (
    <div className="space-y-6">
      {sorted.map((config, idx) => {
        // Check render condition
        if (!evaluateCondition(config.render_condition, formData)) {
          return null;
        }
        
        // Get component from registry
        const Component = COMPONENT_REGISTRY[config.component_id as keyof typeof COMPONENT_REGISTRY] as any;
        if (!Component) {
          console.warn(`Component ${config.component_id} not found in registry`);
          return null;
        }
        
        // Map form data to component props
        const props = mapFieldsToProps(config.field_mapping, formData);
        
        // Provide defaults for components that need them
        const finalProps = { ...props };
        if (config.component_id === 'cost-breakdown-card' && !finalProps.items) {
          finalProps.items = [];
        }
        
        return <Component key={`${config.component_id}-${idx}`} {...finalProps} />;
      })}
    </div>
  );
}
