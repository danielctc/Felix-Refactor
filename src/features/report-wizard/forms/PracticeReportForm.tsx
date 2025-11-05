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
import {
  PracticeReportFormValues,
  PRACTICE_AREAS,
  MATURITY_LEVELS,
  ORGANIZATION_SIZES,
  PRIMARY_CHALLENGES,
  IMPLEMENTATION_TIMELINES,
  SUCCESS_METRICS,
} from "../schemas/practice.schema";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, Shield, FileCheck, Users, DollarSign, 
  Zap, CheckCircle, Eye, MessageSquare, GraduationCap 
} from "lucide-react";
import { VideoUpload } from "@/components/VideoUpload";
import { AdvancedCustomization } from "../components/AdvancedCustomization";
import { useDashboardAuth } from "@/components/DashboardLayout";

const challengeIcons: Record<string, any> = {
  TrendingUp, Shield, FileCheck, Users, DollarSign,
  Zap, CheckCircle, Eye, MessageSquare, GraduationCap,
};

interface PracticeReportFormProps {
  form: UseFormReturn<PracticeReportFormValues>;
  currentStep: number;
}

export function PracticeReportForm({ form, currentStep }: PracticeReportFormProps) {
  const { isAdmin } = useDashboardAuth();
  const selectedMaturity = MATURITY_LEVELS.find(
    (level) => level.value === form.watch("maturityLevel")
  );

  if (currentStep === 1) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Practice Area & Maturity</CardTitle>
          <CardDescription>
            Define the practice area and your current maturity level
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
                  <Input placeholder="e.g., DevOps Transformation Strategy 2024" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="practiceArea"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Practice Area</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a practice area" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PRACTICE_AREAS.map((area) => (
                      <SelectItem key={area.value} value={area.value}>
                        <div>
                          <div className="font-medium">{area.label}</div>
                          <div className="text-sm text-muted-foreground">
                            {area.description}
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
            name="maturityLevel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Current Maturity Level</FormLabel>
                <FormDescription className="mb-3">
                  Where is your organization today?
                </FormDescription>
                <FormControl>
                  <RadioGroup
                    onValueChange={field.onChange}
                    value={field.value}
                    className="space-y-3"
                  >
                    {MATURITY_LEVELS.map((level) => (
                      <div
                        key={level.value}
                        className="flex items-start space-x-3 space-y-0 rounded-md border p-4 hover:bg-muted/50"
                      >
                        <RadioGroupItem value={level.value} />
                        <div className="flex-1 space-y-2 leading-none">
                          <div className="flex items-center gap-2">
                            <Label className="font-medium cursor-pointer">
                              Level {level.level}: {level.label}
                            </Label>
                            <Badge variant="outline" className="text-xs">
                              {level.level}/5
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {level.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </RadioGroup>
                </FormControl>
                {selectedMaturity && (
                  <div className="mt-3 p-3 bg-muted rounded-md">
                    <p className="text-sm font-medium mb-2">Characteristics:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {selectedMaturity.characteristics.map((char, i) => (
                        <li key={i}>• {char}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="organizationSize"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Organization Size</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select organization size" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {ORGANIZATION_SIZES.map((size) => (
                      <SelectItem key={size.value} value={size.value}>
                        <div>
                          <div className="font-medium">{size.label}</div>
                          <div className="text-sm text-muted-foreground">
                            {size.description}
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
        </CardContent>
      </Card>
    );
  }

  if (currentStep === 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Challenges & Implementation</CardTitle>
          <CardDescription>
            Define your key challenges and implementation goals
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <FormField
            control={form.control}
            name="primaryChallenges"
            render={() => (
              <FormItem>
                <FormLabel>Primary Challenges (Select 1-5)</FormLabel>
                <FormDescription className="mb-3">
                  What are your biggest pain points?
                </FormDescription>
                <div className="grid grid-cols-2 gap-3">
                  {PRIMARY_CHALLENGES.map((challenge) => {
                    const Icon = challengeIcons[challenge.icon];
                    return (
                      <FormField
                        key={challenge.value}
                        control={form.control}
                        name="primaryChallenges"
                        render={({ field }) => (
                          <div className="flex items-center space-x-3 rounded-md border p-3 hover:bg-muted/50">
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes(challenge.value)}
                                onCheckedChange={(checked) => {
                                  const current = field.value || [];
                                  const updated = checked
                                    ? [...current, challenge.value]
                                    : current.filter((v) => v !== challenge.value);
                                  field.onChange(updated);
                                }}
                              />
                            </FormControl>
                            {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
                            <FormLabel className="font-normal cursor-pointer text-sm">
                              {challenge.label}
                            </FormLabel>
                          </div>
                        )}
                      />
                    );
                  })}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="implementationTimeline"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Implementation Timeline</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select timeline" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {IMPLEMENTATION_TIMELINES.map((timeline) => (
                      <SelectItem key={timeline.value} value={timeline.value}>
                        <div>
                          <div className="font-medium">{timeline.label}</div>
                          <div className="text-sm text-muted-foreground">
                            {timeline.description}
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
            name="successMetrics"
            render={() => (
              <FormItem>
                <FormLabel>Success Metrics (Optional)</FormLabel>
                <FormDescription className="mb-3">
                  How will you measure success?
                </FormDescription>
                <div className="grid grid-cols-2 gap-3">
                  {SUCCESS_METRICS.map((metric) => (
                    <FormField
                      key={metric.value}
                      control={form.control}
                      name="successMetrics"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(metric.value)}
                              onCheckedChange={(checked) => {
                                const current = field.value || [];
                                const updated = checked
                                  ? [...current, metric.value]
                                  : current.filter((v) => v !== metric.value);
                                field.onChange(updated);
                              }}
                            />
                          </FormControl>
                          <FormLabel className="font-normal cursor-pointer text-sm">
                            {metric.label}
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

          <FormField
            control={form.control}
            name="customMetrics"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Custom Metrics (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="List any additional metrics specific to your organization..."
                    className="min-h-[60px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="industry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Industry (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Healthcare, Finance" {...field} />
                  </FormControl>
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
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="e.g., 50"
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
                    placeholder="What specific questions should this practice guide answer?"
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
                    placeholder="Any other relevant information about your current state or goals..."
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
