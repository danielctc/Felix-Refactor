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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EntityCombobox } from "../components/EntityCombobox";
import {
  ComparisonReportFormValues,
  COMPARISON_DIMENSIONS,
  TEAM_SIZES,
  INDUSTRIES,
  REPORT_SECTIONS,
} from "../schemas/comparison.schema";
import { usePartners } from "@/features/partners/hooks";
import { VideoUpload } from "@/components/VideoUpload";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { SimpleCustomization } from "../components/SimpleCustomization";
import { Switch } from "@/components/ui/switch";
import { SaveTemplateDialog } from "../components/SaveTemplateDialog";
import { LoadTemplateDialog } from "../components/LoadTemplateDialog";
import { toast } from "sonner";

interface ComparisonReportFormProps {
  form: UseFormReturn<ComparisonReportFormValues>;
  currentStep: number;
}

export function ComparisonReportForm({ form, currentStep }: ComparisonReportFormProps) {
  const { data: partners } = usePartners();
  const partnerNames = partners?.map((p) => p.name) || [];
  const { isAdmin } = useDashboardAuth();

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
          reportType="comparison"
          onTemplateLoad={handleLoadTemplate}
        />
        <SaveTemplateDialog
          reportType="comparison"
          formValues={form.getValues()}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>What would you like to compare?</CardTitle>
          <CardDescription>
            Select entities to compare - vendors, technologies, or solutions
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
                  <Input placeholder="e.g., Cloud Platform Comparison 2024" {...field} />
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
            name="entities"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Entities to Compare (2-10)</FormLabel>
                <FormControl>
                  <EntityCombobox
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={partnerNames}
                    placeholder="Type to search or add custom entities..."
                    maxItems={10}
                  />
                </FormControl>
                <FormDescription>
                  Select from suggestions or type custom entities. Press Enter to add.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dimensions"
            render={() => (
              <FormItem>
                <FormLabel>Comparison Dimensions (Select 1-8)</FormLabel>
                <FormDescription className="mb-3">
                  Choose the aspects you want to compare
                </FormDescription>
                <div className="grid grid-cols-2 gap-3">
                  {COMPARISON_DIMENSIONS.map((dimension) => (
                    <FormField
                      key={dimension.value}
                      control={form.control}
                      name="dimensions"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(dimension.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const updated = checked
                                  ? [...current, dimension.value]
                                  : current.filter((v) => v !== dimension.value);
                                field.onChange(updated);
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer">
                            {dimension.label}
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
          <CardTitle>Context & Requirements</CardTitle>
          <CardDescription>
            Help us tailor the comparison to your specific needs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="industry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Industry (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select industry" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {INDUSTRIES.map((industry) => (
                        <SelectItem key={industry} value={industry.toLowerCase()}>
                          {industry}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="teamSize"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Team Size (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team size" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TEAM_SIZES.map((size) => (
                        <SelectItem key={size.value} value={size.value}>
                          {size.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="budgetMin"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Min Budget (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 10000"
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="budgetMax"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Budget (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 50000"
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </FormControl>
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
                    placeholder="What specific questions should this comparison answer?"
                    className="min-h-[80px]"
                    {...field}
                    value={field.value || ""}
                  />
                </FormControl>
                <FormDescription>
                  e.g., "Which option provides the best ROI for a mid-sized team?"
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
                    value={field.value || ""}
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
