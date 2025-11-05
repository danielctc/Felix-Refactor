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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { EntityCombobox } from "../components/EntityCombobox";
import {
  TechnologyReportFormValues,
  TECHNOLOGY_CATEGORIES,
  DEPLOYMENT_MODELS,
  INTEGRATION_OPTIONS,
  COMPLIANCE_REQUIREMENTS,
  DATA_VOLUMES,
} from "../schemas/technology.schema";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { VideoUpload } from "@/components/VideoUpload";
import { AdvancedCustomization } from "../components/AdvancedCustomization";
import { useDashboardAuth } from "@/components/DashboardLayout";

interface TechnologyReportFormProps {
  form: UseFormReturn<TechnologyReportFormValues>;
  currentStep: number;
}

export function TechnologyReportForm({ form, currentStep }: TechnologyReportFormProps) {
  const { isAdmin } = useDashboardAuth();
  const selectedCategory = TECHNOLOGY_CATEGORIES.find(
    (cat) => cat.value === form.watch("category")
  );

  if (currentStep === 1) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Technology Details</CardTitle>
          <CardDescription>
            Tell us about the technology you're evaluating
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
                  <Input placeholder="e.g., Snowflake Data Warehouse Evaluation" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="technologyName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Technology Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Snowflake, Kubernetes, Datadog" {...field} />
                </FormControl>
                <FormDescription>
                  The specific technology, platform, or tool you're analyzing
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Technology Category</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {TECHNOLOGY_CATEGORIES.map((cat) => (
                      <SelectGroup key={cat.value}>
                        <SelectLabel>{cat.label}</SelectLabel>
                        <SelectItem value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  {selectedCategory && (
                    <div className="mt-2">
                      <span className="text-sm font-medium">Common subcategories: </span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {selectedCategory.subcategories.map((sub) => (
                          <Badge key={sub} variant="secondary" className="text-xs">
                            {sub}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="deploymentModel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Deployment Model</FormLabel>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    value={field.value}
                    className="space-y-3"
                  >
                    {DEPLOYMENT_MODELS.map((model) => (
                      <div
                        key={model.value}
                        className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-muted/50"
                      >
                        <RadioGroupItem value={model.value} />
                        <div className="space-y-1 leading-none">
                          <Label className="font-medium cursor-pointer">
                            {model.label}
                          </Label>
                          <p className="text-sm text-muted-foreground">
                            {model.description}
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
        </CardContent>
      </Card>
    );
  }

  if (currentStep === 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Integration & Compliance</CardTitle>
          <CardDescription>
            Define technical requirements and compliance needs
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormField
            control={form.control}
            name="integrationRequirements"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Required Integrations (Optional)</FormLabel>
                <FormControl>
                  <EntityCombobox
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={INTEGRATION_OPTIONS}
                    placeholder="Select required integrations..."
                    maxItems={10}
                  />
                </FormControl>
                <FormDescription>
                  Systems this technology must integrate with
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="customIntegrations"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Custom Integration Notes (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe any custom integration requirements..."
                    className="min-h-[60px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="complianceRequirements"
            render={() => (
              <FormItem>
                <FormLabel>Compliance Requirements (Optional)</FormLabel>
                <FormDescription className="mb-3">
                  Select all applicable compliance standards
                </FormDescription>
                <div className="space-y-3">
                  {COMPLIANCE_REQUIREMENTS.map((req) => (
                    <FormField
                      key={req.value}
                      control={form.control}
                      name="complianceRequirements"
                      render={({ field }) => (
                        <div className="flex items-start space-x-3 rounded-md border p-3 hover:bg-muted/50">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(req.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const updated = checked
                                  ? [...current, req.value]
                                  : current.filter((v) => v !== req.value);
                                field.onChange(updated);
                              }}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <Label className="font-medium cursor-pointer">
                              {req.label}
                            </Label>
                            <p className="text-sm text-muted-foreground">
                              {req.description}
                            </p>
                          </div>
                        </div>
                      )}
                    />
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="technicalStack"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Technical Stack (Optional)</FormLabel>
                <FormControl>
                  <EntityCombobox
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={[]}
                    placeholder="Add technologies in your current stack..."
                  />
                </FormControl>
                <FormDescription>
                  For compatibility analysis with existing infrastructure
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="border-t pt-6">
            <FormField
              control={form.control}
              name="hasMigration"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Migration Required</FormLabel>
                    <FormDescription>
                      Are you migrating from an existing solution?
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
          </div>

          {form.watch("hasMigration") && (
            <div className="space-y-4 ml-4 border-l-2 pl-4">
              <FormField
                control={form.control}
                name="currentSolution"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current Solution</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Oracle Database" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="dataVolume"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data Volume</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select data volume" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {DATA_VOLUMES.map((vol) => (
                          <SelectItem key={vol.value} value={vol.value}>
                            <div>
                              <div className="font-medium">{vol.label}</div>
                              <div className="text-sm text-muted-foreground">
                                {vol.description}
                              </div>
                            </div>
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
                name="migrationTimeline"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Migration Timeline</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 6 months, Q3 2024" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}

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
    // Only show advanced customization to admins
    if (!isAdmin) {
      return null;
    }
    return <AdvancedCustomization form={form} />;
  }

  return null;
}
