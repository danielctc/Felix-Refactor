/**
 * AGILE ADOPTION WIZARD
 * Specialized form for Agile & Scrum adoption strategy reports
 */

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { FormField, FormItem, FormLabel, FormDescription, FormControl } from "@/components/ui/form";

const agileWizardSchema = z.object({
  reportName: z.string().min(1, "Report name is required"),
  
  // Privacy
  isConfidential: z.boolean().default(false),
  
  // Organization Context
  organizationSize: z.enum(["startup", "mid_market", "enterprise"]),
  currentMethodology: z.string().min(1, "Current methodology required"),
  maturityLevel: z.enum(["exploring", "adopting", "scaling", "optimizing"]),
  
  // Agile-Specific
  teamCount: z.number().min(1).max(100),
  averageTeamSize: z.number().min(3).max(15),
  sprintDuration: z.enum(["1_week", "2_weeks", "3_weeks", "4_weeks"]),
  scrumRoles: z.array(z.string()).min(1, "Select at least one role"),
  
  // Challenges & Goals
  primaryChallenges: z.array(z.string()).min(1, "Select at least one challenge"),
  successMetrics: z.array(z.string()).min(1, "Select at least one metric"),
  implementationTimeline: z.enum(["immediate", "short_term", "medium_term", "long_term"]),
  
  // Deliverables
  includeGanttChart: z.boolean(),
  includeSprintPlan: z.boolean(),
  includeMetricsDashboard: z.boolean(),
  includeTrainingPlan: z.boolean(),
  
  // Additional Context
  additionalContext: z.string().optional(),
  
  // Styling (simplified - always comprehensive depth)
  theme: z.enum(["professional", "modern", "minimal"]),
  audience: z.enum(["technical", "business", "executive"]),
  themeMode: z.enum(["light", "dark"]),
});

type AgileWizardValues = z.infer<typeof agileWizardSchema>;

interface AgileWizardFormProps {
  onSubmit: (values: any) => void;
  defaultValues?: Partial<AgileWizardValues>;
}

export function AgileWizardForm({ onSubmit, defaultValues }: AgileWizardFormProps) {
  const form = useForm<AgileWizardValues>({
    resolver: zodResolver(agileWizardSchema),
    defaultValues: {
      reportName: defaultValues?.reportName || "Agile Adoption Strategy",
      isConfidential: defaultValues?.isConfidential ?? false,
      organizationSize: defaultValues?.organizationSize || "mid_market",
      currentMethodology: defaultValues?.currentMethodology || "Waterfall",
      maturityLevel: defaultValues?.maturityLevel || "exploring",
      teamCount: defaultValues?.teamCount || 5,
      averageTeamSize: defaultValues?.averageTeamSize || 7,
      sprintDuration: defaultValues?.sprintDuration || "2_weeks",
      scrumRoles: defaultValues?.scrumRoles || [],
      primaryChallenges: defaultValues?.primaryChallenges || [],
      successMetrics: defaultValues?.successMetrics || [],
      implementationTimeline: defaultValues?.implementationTimeline || "medium_term",
      includeGanttChart: defaultValues?.includeGanttChart ?? true,
      includeSprintPlan: defaultValues?.includeSprintPlan ?? true,
      includeMetricsDashboard: defaultValues?.includeMetricsDashboard ?? true,
      includeTrainingPlan: defaultValues?.includeTrainingPlan ?? true,
      additionalContext: defaultValues?.additionalContext || "",
      theme: defaultValues?.theme || "professional",
      audience: defaultValues?.audience || "business",
      themeMode: defaultValues?.themeMode || "dark",
    },
  });

  const scrumRoleOptions = [
    { id: "scrum_master", label: "Scrum Master" },
    { id: "product_owner", label: "Product Owner" },
    { id: "dev_team", label: "Development Team" },
    { id: "agile_coach", label: "Agile Coach" },
  ];

  const challengeOptions = [
    { id: "culture", label: "Cultural resistance" },
    { id: "adoption", label: "Team adoption" },
    { id: "tooling", label: "Tool selection" },
    { id: "scaling", label: "Scaling agile" },
    { id: "leadership", label: "Leadership buy-in" },
    { id: "training", label: "Skills & training" },
  ];

  const metricsOptions = [
    { id: "velocity", label: "Team velocity" },
    { id: "cycle_time", label: "Cycle time" },
    { id: "quality", label: "Quality metrics" },
    { id: "satisfaction", label: "Team satisfaction" },
    { id: "predictability", label: "Delivery predictability" },
    { id: "value", label: "Business value delivered" },
  ];

  const handleSubmit = (values: AgileWizardValues) => {
    console.log('[AgileWizardForm] Form submitted', {
      values,
      errors: form.formState.errors,
      isValid: form.formState.isValid,
    });
    
    try {
      onSubmit(values);
      console.log('[AgileWizardForm] onSubmit callback completed successfully');
    } catch (error) {
      console.error('[AgileWizardForm] Error in onSubmit callback:', error);
      throw error;
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        {/* Report Basics */}
        <Card>
          <CardHeader>
            <CardTitle>Report Overview</CardTitle>
            <CardDescription>Basic information about your Agile adoption report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="reportName">Report Name</Label>
              <Input
                id="reportName"
                {...form.register("reportName")}
                placeholder="e.g., Agile Transformation Roadmap 2025"
              />
              {form.formState.errors.reportName && (
                <p className="text-sm text-destructive mt-1">{form.formState.errors.reportName.message}</p>
              )}
            </div>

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

            <div>
              <Label htmlFor="organizationSize">Organisation Size</Label>
              <Select
                value={form.watch("organizationSize")}
                onValueChange={(value: any) => form.setValue("organizationSize", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="startup">Startup (1-50 employees)</SelectItem>
                  <SelectItem value="mid_market">Mid-Market (51-500 employees)</SelectItem>
                  <SelectItem value="enterprise">Enterprise (500+ employees)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="currentMethodology">Current Methodology</Label>
              <Input
                id="currentMethodology"
                {...form.register("currentMethodology")}
                placeholder="e.g., Waterfall, Ad-hoc, Hybrid"
              />
            </div>

            <div>
              <Label htmlFor="maturityLevel">Agile Maturity Level</Label>
              <Select
                value={form.watch("maturityLevel")}
                onValueChange={(value: any) => form.setValue("maturityLevel", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="exploring">Exploring (Just learning)</SelectItem>
                  <SelectItem value="adopting">Adopting (Starting implementation)</SelectItem>
                  <SelectItem value="scaling">Scaling (Expanding across teams)</SelectItem>
                  <SelectItem value="optimizing">Optimizing (Continuous improvement)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Team Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Team Structure</CardTitle>
            <CardDescription>Details about your teams and sprint configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="teamCount">Number of Teams</Label>
                <Input
                  id="teamCount"
                  type="number"
                  {...form.register("teamCount", { valueAsNumber: true })}
                  min={1}
                  max={100}
                />
              </div>

              <div>
                <Label htmlFor="averageTeamSize">Average Team Size</Label>
                <Input
                  id="averageTeamSize"
                  type="number"
                  {...form.register("averageTeamSize", { valueAsNumber: true })}
                  min={3}
                  max={15}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="sprintDuration">Sprint Duration</Label>
              <Select
                value={form.watch("sprintDuration")}
                onValueChange={(value: any) => form.setValue("sprintDuration", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1_week">1 Week</SelectItem>
                  <SelectItem value="2_weeks">2 Weeks</SelectItem>
                  <SelectItem value="3_weeks">3 Weeks</SelectItem>
                  <SelectItem value="4_weeks">4 Weeks</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Scrum Roles to Include</Label>
              <div className="space-y-2 mt-2">
                {scrumRoleOptions.map((role) => (
                  <div key={role.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={role.id}
                      checked={form.watch("scrumRoles")?.includes(role.id)}
                      onCheckedChange={(checked) => {
                        const current = form.watch("scrumRoles") || [];
                        if (checked) {
                          form.setValue("scrumRoles", [...current, role.id]);
                        } else {
                          form.setValue("scrumRoles", current.filter((r) => r !== role.id));
                        }
                      }}
                    />
                    <Label htmlFor={role.id} className="font-normal cursor-pointer">
                      {role.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Challenges & Goals */}
        <Card>
          <CardHeader>
            <CardTitle>Challenges & Success Metrics</CardTitle>
            <CardDescription>What you're trying to solve and how you'll measure success</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Primary Challenges</Label>
              <div className="space-y-2 mt-2">
                {challengeOptions.map((challenge) => (
                  <div key={challenge.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={challenge.id}
                      checked={form.watch("primaryChallenges")?.includes(challenge.id)}
                      onCheckedChange={(checked) => {
                        const current = form.watch("primaryChallenges") || [];
                        if (checked) {
                          form.setValue("primaryChallenges", [...current, challenge.id]);
                        } else {
                          form.setValue("primaryChallenges", current.filter((c) => c !== challenge.id));
                        }
                      }}
                    />
                    <Label htmlFor={challenge.id} className="font-normal cursor-pointer">
                      {challenge.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Success Metrics</Label>
              <div className="space-y-2 mt-2">
                {metricsOptions.map((metric) => (
                  <div key={metric.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={metric.id}
                      checked={form.watch("successMetrics")?.includes(metric.id)}
                      onCheckedChange={(checked) => {
                        const current = form.watch("successMetrics") || [];
                        if (checked) {
                          form.setValue("successMetrics", [...current, metric.id]);
                        } else {
                          form.setValue("successMetrics", current.filter((m) => m !== metric.id));
                        }
                      }}
                    />
                    <Label htmlFor={metric.id} className="font-normal cursor-pointer">
                      {metric.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="implementationTimeline">Implementation Timeline</Label>
              <Select
                value={form.watch("implementationTimeline")}
                onValueChange={(value: any) => form.setValue("implementationTimeline", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate (1-3 months)</SelectItem>
                  <SelectItem value="short_term">Short-term (3-6 months)</SelectItem>
                  <SelectItem value="medium_term">Medium-term (6-12 months)</SelectItem>
                  <SelectItem value="long_term">Long-term (12+ months)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Deliverables */}
        <Card>
          <CardHeader>
            <CardTitle>Report Deliverables</CardTitle>
            <CardDescription>What to include in your agile adoption report</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeGanttChart"
                checked={form.watch("includeGanttChart")}
                onCheckedChange={(checked) => form.setValue("includeGanttChart", checked === true)}
              />
              <Label htmlFor="includeGanttChart" className="font-normal cursor-pointer">
                Gantt Chart (Timeline & Phases)
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeSprintPlan"
                checked={form.watch("includeSprintPlan")}
                onCheckedChange={(checked) => form.setValue("includeSprintPlan", checked === true)}
              />
              <Label htmlFor="includeSprintPlan" className="font-normal cursor-pointer">
                Sprint Planning Guide
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeMetricsDashboard"
                checked={form.watch("includeMetricsDashboard")}
                onCheckedChange={(checked) => form.setValue("includeMetricsDashboard", checked === true)}
              />
              <Label htmlFor="includeMetricsDashboard" className="font-normal cursor-pointer">
                Metrics Dashboard Design
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeTrainingPlan"
                checked={form.watch("includeTrainingPlan")}
                onCheckedChange={(checked) => form.setValue("includeTrainingPlan", checked === true)}
              />
              <Label htmlFor="includeTrainingPlan" className="font-normal cursor-pointer">
                Training & Coaching Plan
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Additional Context */}
        <Card>
          <CardHeader>
            <CardTitle>Additional Context</CardTitle>
            <CardDescription>Any specific requirements or focus areas</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              {...form.register("additionalContext")}
              placeholder="e.g., Focus on remote team collaboration, emphasize DevOps integration, include change management strategies..."
              rows={4}
            />
          </CardContent>
        </Card>

        {/* Styling Options */}
        <Card>
          <CardHeader>
            <CardTitle>Report Styling</CardTitle>
            <CardDescription>Customize the look and feel</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="theme">Visual Theme</Label>
                <Select
                  value={form.watch("theme")}
                  onValueChange={(value: any) => form.setValue("theme", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="modern">Modern</SelectItem>
                    <SelectItem value="minimal">Minimal</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="audience">Target Audience</Label>
                <Select
                  value={form.watch("audience")}
                  onValueChange={(value: any) => form.setValue("audience", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technical">Technical Teams</SelectItem>
                    <SelectItem value="business">Business Leaders</SelectItem>
                    <SelectItem value="executive">Executive Leadership</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" size="lg" className="w-full">
          Generate Agile Adoption Report
        </Button>
      </form>
    </Form>
  );
}
