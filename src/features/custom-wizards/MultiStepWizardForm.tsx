import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Step {
  id: string;
  title: string;
  description?: string;
  fields: any[];
}

interface MultiStepWizardFormProps {
  steps: Step[];
  onSubmit: (data: any) => void;
  preview?: boolean;
}

export function MultiStepWizardForm({ steps, onSubmit, preview }: MultiStepWizardFormProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  const form = useForm({
    defaultValues: formData,
  });

  // Scroll to top of card when step changes
  useEffect(() => {
    if (cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [currentStepIndex]);

  if (!steps || steps.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground border border-dashed rounded-lg">
        <p className="text-lg font-medium mb-2">No Steps Defined</p>
        <p className="text-sm">This wizard doesn't have any steps configured yet.</p>
      </div>
    );
  }

  const currentStep = steps[currentStepIndex];
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  const handleStepSubmit = form.handleSubmit((stepData) => {
    console.log('[MultiStepWizardForm] Step submit:', {
      currentStepIndex,
      stepData,
      formData,
    });

    // Merge current step data with accumulated form data
    const updatedData = { ...formData, ...stepData };
    setFormData(updatedData);

    if (currentStepIndex < steps.length - 1) {
      // Move to next step
      console.log(`[MultiStepWizardForm] Moving to step ${currentStepIndex + 1}`);
      setCurrentStepIndex(currentStepIndex + 1);
      // Reset form with updated data
      form.reset(updatedData);
    } else {
      // Final step - submit entire form
      console.log('[MultiStepWizardForm] Final submission:', updatedData);
      try {
        onSubmit(updatedData);
      } catch (error) {
        console.error('[MultiStepWizardForm] Submission error:', error);
      }
    }
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleStepSubmit(e);
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  };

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
                  <Select onValueChange={formField.onChange} value={formField.value}>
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
      case "date":
        return (
          <FormField
            key={field.id}
            control={form.control}
            name={field.id}
            render={({ field: formField }) => (
              <FormItem>
                <FormLabel>{field.label} {field.required && "*"}</FormLabel>
                <FormControl>
                  <Input {...formField} type={field.type} placeholder={field.placeholder} min={field.min} max={field.max} />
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

  return (
    <div className="space-y-6">
      {/* Progress indicator */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Step {currentStepIndex + 1} of {steps.length}</span>
          <span>{Math.round(progress)}% Complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Current step */}
      <Card ref={cardRef} key={`step-${currentStepIndex}`}>
        <CardHeader className="relative z-10 bg-card">
          <CardTitle>{currentStep.title}</CardTitle>
          {currentStep.description && (
            <CardDescription>{currentStep.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          <Form {...form}>
            <form onSubmit={handleFormSubmit} className="space-y-6 pb-4">
              {currentStep.fields.map((field) => renderField(field))}

              {/* Navigation buttons */}
              <div className="flex justify-between pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  disabled={currentStepIndex === 0}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                <Button type="submit">
                  {currentStepIndex < steps.length - 1 ? (
                    <>
                      Next
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </>
                  ) : (
                    preview ? "Test Submit" : "Generate Report"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Step indicator dots */}
      <div className="flex justify-center gap-2">
        {steps.map((step, index) => (
          <button
            key={step.id}
            onClick={() => {
              setCurrentStepIndex(index);
              form.reset(formData);
            }}
            className={`h-2 rounded-full transition-all ${
              index === currentStepIndex
                ? "w-8 bg-primary"
                : index < currentStepIndex
                ? "w-2 bg-primary/50"
                : "w-2 bg-muted"
            }`}
            aria-label={`Go to step ${index + 1}: ${step.title}`}
          />
        ))}
      </div>
    </div>
  );
}
