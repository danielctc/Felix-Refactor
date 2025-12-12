import { useForm } from "react-hook-form";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DynamicWizardFormProps {
  schema: {
    fields: Array<{
      id: string;
      label: string;
      type: string;
      placeholder?: string;
      description?: string;
      required?: boolean;
      options?: string[];
      validation?: any;
    }>;
    sections?: Array<{
      id: string;
      title: string;
      fields: string[];
    }>;
  };
  onSubmit: (data: any) => void;
  preview?: boolean;
}

export const DynamicWizardForm = ({ schema, onSubmit, preview }: DynamicWizardFormProps) => {
  const form = useForm();

  // Ensure schema has valid structure
  const fields = schema?.fields || [];
  const sections = schema?.sections || [];

  const renderField = (field: any) => {
    switch (field.type) {
      case "textarea":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>{field.label} {field.required && "*"}</FormLabel>
                <FormControl>
                  <Textarea {...formField} placeholder={field.placeholder} rows={3} />
                </FormControl>
                {field.description && <FormDescription>{field.description}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      case "select": {
        const watchedValue = form.watch(field.id);
        const hasOtherOption = (field.options || []).some((opt: any) => 
          (typeof opt === 'string' ? opt : opt.value) === 'other'
        );
        
        return (
          <div key={field.id} className="space-y-2">
            <FormField
              control={form.control}
              name={field.id}
              render={({ field: formField }) => (
                <FormItem>
                  <FormLabel>{field.label} {field.required && "*"}</FormLabel>
                  <Select onValueChange={formField.onChange} defaultValue={formField.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={field.placeholder} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {(field.options || []).map((opt: any) => {
                        const value = typeof opt === 'string' ? opt : opt.value;
                        const label = typeof opt === 'string' ? opt : opt.label;
                        return (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                  {field.description && <FormDescription>{field.description}</FormDescription>}
                  <FormMessage />
                </FormItem>
              )}
            />
            {hasOtherOption && watchedValue === 'other' && (
              <FormField
                control={form.control}
                name={`${field.id}Other`}
                render={({ field: otherField }) => (
                  <FormItem>
                    <FormLabel>Please specify</FormLabel>
                    <FormControl>
                      <Input {...otherField} placeholder="Enter your custom option..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        );
      }

      case "checkbox":
        // Handle checkbox arrays for multi-select
        if (field.options && field.options.length > 0) {
          return (
            <div key={field.id} className="space-y-2">
              <FormLabel>{field.label} {field.required && "*"}</FormLabel>
              {field.description && <FormDescription>{field.description}</FormDescription>}
              <div className="space-y-2">
                {(field.options || []).map((opt: any) => {
                  const value = typeof opt === 'string' ? opt : opt.value;
                  const label = typeof opt === 'string' ? opt : opt.label;
                  return (
                    <FormField
                      key={value}
                      control={form.control}
                      name={field.id}
                      render={({ field: formField }) => (
                        <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border p-3">
                          <FormControl>
                            <Checkbox
                              checked={formField.value?.includes?.(value)}
                              onCheckedChange={(checked) => {
                                const currentValues = formField.value || [];
                                const newValues = checked
                                  ? [...currentValues, value]
                                  : currentValues.filter((v: string) => v !== value);
                                formField.onChange(newValues);
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer">{label}</FormLabel>
                        </FormItem>
                      )}
                    />
                  );
                })}
              </div>
            </div>
          );
        }
        
        // Single checkbox
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: formField }) => (
              <FormItem className="flex items-center space-x-3 space-y-0 rounded-lg border p-4">
                <FormControl>
                  <Checkbox
                    checked={formField.value}
                    onCheckedChange={formField.onChange}
                  />
                </FormControl>
                <div className="space-y-1">
                  <FormLabel>{field.label}</FormLabel>
                  {field.description && <FormDescription>{field.description}</FormDescription>}
                </div>
              </FormItem>
            )}
          />
        );

      case "number":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>{field.label} {field.required && "*"}</FormLabel>
                <FormControl>
                  <Input {...formField} type="number" placeholder={field.placeholder} />
                </FormControl>
                {field.description && <FormDescription>{field.description}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );

      default: // text
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>{field.label} {field.required && "*"}</FormLabel>
                <FormControl>
                  <Input {...formField} placeholder={field.placeholder} />
                </FormControl>
                {field.description && <FormDescription>{field.description}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );
    }
  };

  // Show error state if no fields defined
  if (!fields || fields.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground border border-dashed rounded-lg">
        <p className="text-lg font-medium mb-2">No Fields Defined</p>
        <p className="text-sm">This wizard doesn't have any fields configured yet.</p>
      </div>
    );
  }

  // Group fields by section if sections exist but don't have fields array
  const renderContent = () => {
    if (sections && sections.length > 0) {
      // Check if sections have fields arrays
      const hasFieldArrays = sections.some(s => s.fields && s.fields.length > 0);
      
      if (hasFieldArrays) {
        // Standard structure: sections with fields arrays
        return sections.map((section) => (
          <div key={section.id} className="space-y-4">
            <h3 className="text-lg font-semibold">{section.title}</h3>
            {(section.fields || []).map((fieldId) => {
              const field = fields.find((f) => f.id === fieldId);
              return field ? renderField(field) : null;
            })}
          </div>
        ));
      } else {
        // Alternative structure: fields reference section via property
        console.log('[DynamicWizardForm] Grouping fields by section property');
        return sections.map((section) => {
          const sectionFields = fields.filter((f: any) => f.section === section.id);
          console.log(`[DynamicWizardForm] Section ${section.id} has ${sectionFields.length} fields`);
          
          if (sectionFields.length === 0) return null;
          
          return (
            <div key={section.id} className="space-y-4">
              <h3 className="text-lg font-semibold">{section.title}</h3>
              {sectionFields.map((field) => renderField(field))}
            </div>
          );
        }).filter(Boolean);
      }
    }
    
    // No sections - render all fields
    return fields.map((field) => renderField(field));
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-4">
        {renderContent()}

        <div className="flex justify-end">
          <Button type="submit">
            {preview ? "Test Submit" : "Generate Report"}
          </Button>
        </div>
      </form>
    </Form>
  );
};
