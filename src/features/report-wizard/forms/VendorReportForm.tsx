import { UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EntityCombobox } from "../components/EntityCombobox";
import {
  VendorReportFormValues,
  EVALUATION_PURPOSES,
  FOCUS_AREAS,
  DEAL_STAGES,
} from "../schemas/vendor.schema";
import { usePartners } from "@/features/partners/hooks";
import { Label } from "@/components/ui/label";
import { VideoUpload } from "@/components/VideoUpload";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { useState } from "react";
import { SimpleCustomization } from "../components/SimpleCustomization";
import { Switch } from "@/components/ui/switch";
import { SaveTemplateDialog } from "../components/SaveTemplateDialog";
import { LoadTemplateDialog } from "../components/LoadTemplateDialog";
import { toast } from "sonner";

interface VendorReportFormProps {
  form: UseFormReturn<VendorReportFormValues>;
  currentStep: number;
}

export function VendorReportForm({ form, currentStep }: VendorReportFormProps) {
  const { data: partners } = usePartners();
  const partnerNames = partners?.map((p) => p.name) || [];
  const { isAdmin } = useDashboardAuth();
  const [vendorComboOpen, setVendorComboOpen] = useState(false);

  const handleLoadTemplate = (templateData: any, templateName: string) => {
    Object.keys(templateData).forEach((key) => {
      if (templateData[key] !== undefined) {
        form.setValue(key as any, templateData[key]);
      }
    });
    toast.success(`Template "${templateName}" loaded successfully`);
  };

  if (currentStep === 1) {
    return (
      <>
      <div className="flex justify-end gap-2 mb-4">
        <LoadTemplateDialog
          reportType="vendor"
          onTemplateLoad={handleLoadTemplate}
        />
        <SaveTemplateDialog
          reportType="vendor"
          formValues={form.getValues()}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Which vendor are you evaluating?</CardTitle>
          <CardDescription>
            Tell us about the vendor and your evaluation purpose
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormField
            control={form.control}
            name="reportName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Report Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Salesforce Evaluation Q1 2024" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="vendorName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vendor Name</FormLabel>
                <FormControl>
                  <Popover open={vendorComboOpen} onOpenChange={setVendorComboOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={vendorComboOpen}
                        className="w-full justify-between"
                      >
                        {field.value || "Select or type vendor name"}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0 z-50" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Type to search or add custom vendor..."
                          value={field.value || ""}
                          onValueChange={field.onChange}
                        />
                        <CommandList>
                          <CommandEmpty>
                            <div className="py-6 text-center text-sm">
                              Press <kbd className="px-2 py-1 text-xs bg-muted rounded border">Enter</kbd> to use "{field.value}"
                            </div>
                          </CommandEmpty>
                          {partnerNames
                            .filter((name) =>
                              name.toLowerCase().includes((field.value || "").toLowerCase())
                            )
                            .map((name) => (
                              <CommandItem
                                key={name}
                                value={name}
                                onSelect={() => {
                                  field.onChange(name);
                                  setVendorComboOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    field.value === name ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {name}
                              </CommandItem>
                            ))}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </FormControl>
                <FormDescription>
                  Select from our database or enter a custom vendor
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="evaluationPurpose"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Evaluation Purpose</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    value={field.value}
                    className="space-y-3"
                  >
                    {EVALUATION_PURPOSES.map((purpose) => (
                      <div
                        key={purpose.value}
                        className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-muted/50"
                      >
                        <RadioGroupItem value={purpose.value} />
                        <div className="space-y-1 leading-none">
                          <Label className="font-medium cursor-pointer">
                            {purpose.label}
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            {purpose.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isConfidential"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Keep Report Private</FormLabel>
                  <FormDescription>
                    Private reports are only visible to you and admins
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="focusAreas"
            render={() => (
              <FormItem>
                <FormLabel>Focus Areas (Select 1-5)</FormLabel>
                <FormDescription className="mb-3">
                  What aspects are most important for your evaluation?
                </FormDescription>
                <div className="grid grid-cols-2 gap-3">
                  {FOCUS_AREAS.map((area) => (
                    <FormField
                      key={area.value}
                      control={form.control}
                      name="focusAreas"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(area.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const updated = checked
                                  ? [...current, area.value]
                                  : current.filter((v) => v !== area.value);
                                field.onChange(updated);
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer">
                            {area.label}
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </CardContent>
      </Card>
      </>
    );
  }

  if (currentStep === 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Evaluation Context</CardTitle>
          <CardDescription>
            Help us understand your current situation and requirements
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormField
            control={form.control}
            name="currentAlternatives"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Alternatives (Optional)</FormLabel>
                <FormControl>
                  <EntityCombobox
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={partnerNames}
                    placeholder="What are you currently using or considering?"
                    maxItems={5}
                  />
                </FormControl>
                <FormDescription>
                  List any current solutions or competitors you're evaluating
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dealStage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Deal Stage (Optional)</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {DEAL_STAGES.map((stage) => (
                      <SelectItem key={stage.value} value={stage.value}>
                        <div>
                          <div className="font-medium">{stage.label}</div>
                          <div className="text-sm text-muted-foreground">
                            {stage.description}
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Where are you in the purchasing process?
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="contractValueMin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Min Contract Value (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 50000"
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormDescription>Annual contract value ($)</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="contractValueMax"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Contract Value (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 200000"
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormDescription>Annual contract value ($)</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="keyQuestions"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Key Questions (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="What specific questions should this evaluation answer?"
                    className="min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  e.g., "Can this vendor scale with our 3-year growth plan?"
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="additionalContext"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Additional Context (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Any other relevant information..."
                    className="min-h-[80px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </CardContent>
      </Card>
    );
  }

  if (currentStep === 3) {
    return <SimpleCustomization form={form} />;
  }

  return null;
}
