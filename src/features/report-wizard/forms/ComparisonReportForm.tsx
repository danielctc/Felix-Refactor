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
import { AdvancedCustomization } from "../components/AdvancedCustomization";
import { SimpleCustomization } from "../components/SimpleCustomization";
import { useDashboardAuth } from "@/components/DashboardLayout";
import { Slider } from "@/components/ui/slider";

interface ComparisonReportFormProps {
  form: UseFormReturn<ComparisonReportFormValues>;
  currentStep: number;
}

export function ComparisonReportForm({ form, currentStep }: ComparisonReportFormProps) {
  const { data: partners } = usePartners();
  const partnerNames = partners?.map((p) => p.name) || [];
  const { isAdmin } = useDashboardAuth();

  if (currentStep === 1) {
    return (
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
    return (
      <Card>
        <CardHeader>
          <CardTitle>Report Customization</CardTitle>
          <CardDescription>
            Adjust detail level, visual style, and presentation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Detail Level Slider */}
          <FormField
            control={form.control}
            name="detailLevel"
            render={({ field }) => {
              const value = field.value || 2000;
              return (
                <FormItem>
                  <FormLabel>Detail Level</FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      <Slider
                        min={500}
                        max={5000}
                        step={500}
                        value={[value]}
                        onValueChange={(vals) => field.onChange(vals[0])}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Concise (500 words)</span>
                        <span>Balanced ({value} words)</span>
                        <span>Comprehensive (5000 words)</span>
                      </div>
                    </div>
                  </FormControl>
                  <FormDescription>Controls the depth of analysis and explanation</FormDescription>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          {/* Chart Density Slider */}
          <FormField
            control={form.control}
            name="chartDensity"
            render={({ field }) => {
              const value = field.value || 10;
              return (
                <FormItem>
                  <FormLabel>Chart Density</FormLabel>
                  <FormControl>
                    <div className="space-y-3">
                      <Slider
                        min={3}
                        max={20}
                        step={1}
                        value={[value]}
                        onValueChange={(vals) => field.onChange(vals[0])}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Minimal (3-5 charts)</span>
                        <span>Standard ({value} charts)</span>
                        <span>Maximum (15-20 charts)</span>
                      </div>
                    </div>
                  </FormControl>
                  <FormDescription>Number of data visualizations to include</FormDescription>
                  <FormMessage />
                </FormItem>
              );
            }}
          />

          {/* Visual Theme */}
          <FormField
            control={form.control}
            name="theme"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Visual Theme</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="default">
                      <div className="flex flex-col">
                        <span>Default</span>
                        <span className="text-xs text-muted-foreground">Clean and professional</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="professional">
                      <div className="flex flex-col">
                        <span>Professional</span>
                        <span className="text-xs text-muted-foreground">Corporate and formal</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="vibrant">
                      <div className="flex flex-col">
                        <span>Vibrant</span>
                        <span className="text-xs text-muted-foreground">Bold and engaging</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Overall look and feel of the report</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Audience */}
          <FormField
            control={form.control}
            name="audience"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target Audience</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="technical">
                      <div className="flex flex-col">
                        <span>Technical</span>
                        <span className="text-xs text-muted-foreground">Developer/architect focus</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="business">
                      <div className="flex flex-col">
                        <span>Business</span>
                        <span className="text-xs text-muted-foreground">Management focus</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="executive">
                      <div className="flex flex-col">
                        <span>Executive</span>
                        <span className="text-xs text-muted-foreground">C-level focus</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="mixed">Mixed</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Adjusts tone and technical depth</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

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
            name="themeMode"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Report Theme</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="dark">Dark Mode</SelectItem>
                    <SelectItem value="light">Light Mode</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Choose the color theme for your report display
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="includedSections"
            render={() => (
              <FormItem>
                <FormLabel>Report Sections (Optional)</FormLabel>
                <FormDescription className="mb-3">
                  Select specific sections to include in your report. Leave empty to include all sections.
                </FormDescription>
                <div className="grid grid-cols-1 gap-3 max-h-[300px] overflow-y-auto pr-2">
                  {REPORT_SECTIONS.map((section) => (
                    <FormField
                      key={section.value}
                      control={form.control}
                      name="includedSections"
                      render={({ field }) => (
                        <FormItem className="flex items-start space-x-3 space-y-0 rounded-md border border-border p-3 hover:bg-muted/50 transition-colors">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(section.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const updated = checked
                                  ? [...current, section.value]
                                  : current.filter((v) => v !== section.value);
                                field.onChange(updated);
                              }}
                            />
                          </FormControl>
                          <div className="flex-1">
                            <FormLabel className="font-medium cursor-pointer">
                              {section.label}
                            </FormLabel>
                            <FormDescription className="text-xs mt-1">
                              {section.description}
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {isAdmin && (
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
          )}
        </CardContent>
      </Card>
    );
  }

  if (currentStep === 4) {
    return <AdvancedCustomization form={form} />;
  }

  return null;
}
