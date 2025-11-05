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
import { AdvancedCustomization } from "../components/AdvancedCustomization";

interface VendorReportFormProps {
  form: UseFormReturn<VendorReportFormValues>;
  currentStep: number;
}

export function VendorReportForm({ form, currentStep }: VendorReportFormProps) {
  const { data: partners } = usePartners();
  const partnerNames = partners?.map((p) => p.name) || [];

  if (currentStep === 1) {
    return (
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
                  <div>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select or type vendor name" />
                      </SelectTrigger>
                      <SelectContent>
                        {partnerNames.map((name) => (
                          <SelectItem key={name} value={name}>
                            {name}
                          </SelectItem>
                        ))}
                        <SelectItem value="__custom__">Custom vendor...</SelectItem>
                      </SelectContent>
                    </Select>
                    {field.value === "__custom__" && (
                      <Input
                        placeholder="Enter vendor name"
                        className="mt-2"
                        onChange={(e) => field.onChange(e.target.value)}
                      />
                    )}
                  </div>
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
    return (
      <Card>
        <CardHeader>
          <CardTitle>Report Preferences</CardTitle>
          <CardDescription>
            Customize the style and detail level of your report
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="audience"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Audience</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="technical">Technical</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                      <SelectItem value="executive">Executive</SelectItem>
                      <SelectItem value="mixed">Mixed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="detailLevel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Detail Level</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="concise">Concise</SelectItem>
                      <SelectItem value="balanced">Balanced</SelectItem>
                      <SelectItem value="comprehensive">Comprehensive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="isConfidential"
            render={({ field }) => (
              <FormItem className="flex items-center space-x-2 space-y-0">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="font-normal cursor-pointer">
                  Mark as confidential
                </FormLabel>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="videoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hero Video (Optional)</FormLabel>
                <FormControl>
                  <VideoUpload
                    onVideoChange={field.onChange}
                    currentVideoUrl={field.value}
                  />
                </FormControl>
                <FormDescription>
                  Add a video to showcase in your report
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </CardContent>
      </Card>
    );
  }

  if (currentStep === 4) {
    return <AdvancedCustomization form={form} />;
  }

  return null;
}
