/**
 * AGILE ROLLOUT PLAN FORM FIELDS
 * 
 * Conditional fields shown when practiceArea === "agile"
 * Easy to modify: adjust fields, add validation, or change layout
 */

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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Target, Users, Package, DollarSign, AlertTriangle, Link as LinkIcon, X } from "lucide-react";
import { PracticeReportFormValues } from "../schemas/practice.schema";

interface AgileRolloutFieldsProps {
  form: UseFormReturn<PracticeReportFormValues>;
}

/**
 * AGILE ROLLOUT FORM SECTION
 * 
 * This component renders when user selects "Agile & Scrum" practice area.
 * Collects project details for delivery plan generation.
 */
export function AgileRolloutFields({ form }: AgileRolloutFieldsProps) {
  const practiceArea = form.watch("practiceArea");
  
  // Only show for agile practice area
  if (practiceArea !== "agile") {
    return null;
  }

  // Helper functions for dynamic arrays
  const addToArray = (fieldName: keyof PracticeReportFormValues, value: string) => {
    const current = form.getValues(fieldName) as string[] || [];
    form.setValue(fieldName as any, [...current, value]);
  };

  const removeFromArray = (fieldName: keyof PracticeReportFormValues, index: number) => {
    const current = form.getValues(fieldName) as string[] || [];
    form.setValue(fieldName as any, current.filter((_, i) => i !== index));
  };

  return (
    <Card className="border-2 border-primary/20 bg-primary/5">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" />
          <CardTitle>Agile Delivery Plan Details</CardTitle>
        </div>
        <CardDescription>
          Configure your agile rollout plan parameters for sprint-based delivery
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* === PROJECT BASICS === */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Package className="h-4 w-4" />
            Project Basics
          </div>
          
          <FormField
            control={form.control}
            name="projectName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Acme Mail Migration" {...field} />
                </FormControl>
                <FormDescription>Internal name for this project</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="projectObjective"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project Objective</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="e.g., Replace legacy mail with secure cloud mail for 200 users"
                    className="min-h-[60px]"
                    {...field}
                  />
                </FormControl>
                <FormDescription>One-sentence summary of what you're delivering</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* === SCOPE === */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Target className="h-4 w-4" />
            Scope Definition
          </div>

          <FormField
            control={form.control}
            name="scopeIn"
            render={({ field }) => (
              <FormItem>
                <FormLabel>In Scope Features</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., Email, Authentication, Archiving"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('scopeIn', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        if (input?.value) {
                          addToArray('scopeIn', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.value || []).map((item, idx) => (
                      <Badge key={idx} variant="secondary">
                        {item}
                        <X
                          className="ml-1 h-3 w-3 cursor-pointer"
                          onClick={() => removeFromArray('scopeIn', idx)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <FormDescription>What capabilities will you deliver? (Press Enter or click Add)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="scopeOut"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Out of Scope</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., File storage, Mobile apps"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('scopeOut', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        if (input?.value) {
                          addToArray('scopeOut', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.value || []).map((item, idx) => (
                      <Badge key={idx} variant="outline">
                        {item}
                        <X
                          className="ml-1 h-3 w-3 cursor-pointer"
                          onClick={() => removeFromArray('scopeOut', idx)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <FormDescription>What's explicitly excluded? (Press Enter or click Add)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* === TIMELINE & BUDGET === */}
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="targetStartDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target Start Date</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input type="date" className="pl-9" {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="targetEndDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Target End Date</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input type="date" className="pl-9" {...field} />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="budgetGbp"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Budget (£ GBP)</FormLabel>
                <FormControl>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="number"
                      className="pl-9"
                      placeholder="25000"
                      {...field}
                      onChange={(e) => field.onChange(e.target.valueAsNumber)}
                    />
                  </div>
                </FormControl>
                <FormDescription>Total project budget</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="riskTolerance"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Risk Tolerance</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select risk tolerance" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="low">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-green-500" />
                        <span>Low (Conservative)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="medium">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                        <span>Medium (Balanced)</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="high">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span>High (Aggressive)</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>How conservative vs aggressive should timelines be?</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* === TEAM & DEPLOYMENT === */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="h-4 w-4" />
            Team & Deployment
          </div>

          <FormField
            control={form.control}
            name="stakeholders"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Team Roles / Stakeholders</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., Project Manager, DevOps, Security"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('stakeholders', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        if (input?.value) {
                          addToArray('stakeholders', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.value || []).map((item, idx) => (
                      <Badge key={idx} variant="secondary">
                        {item}
                        <X
                          className="ml-1 h-3 w-3 cursor-pointer"
                          onClick={() => removeFromArray('stakeholders', idx)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <FormDescription>Key roles involved in delivery (Press Enter or click Add)</FormDescription>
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
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select deployment model" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="saas">SaaS (Cloud-hosted)</SelectItem>
                    <SelectItem value="self_hosted">Self-hosted (On-premises)</SelectItem>
                    <SelectItem value="hybrid">Hybrid (Mixed environment)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Where will the solution be deployed?</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* === PRIORITIES & REQUIREMENTS === */}
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="priorityFeatures"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority Features (Ranked 1-10)</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., SSO, MFA, Archiving"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('priorityFeatures', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        if (input?.value) {
                          addToArray('priorityFeatures', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.value || []).map((item, idx) => (
                      <Badge key={idx} variant="default">
                        #{idx + 1} {item}
                        <X
                          className="ml-1 h-3 w-3 cursor-pointer"
                          onClick={() => removeFromArray('priorityFeatures', idx)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <FormDescription>What features must be delivered first? (Order matters)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="nonfunctionalRequirements"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Non-functional Requirements</FormLabel>
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., UK data residency, 99.9% uptime"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('nonfunctionalRequirements', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        if (input?.value) {
                          addToArray('nonfunctionalRequirements', input.value);
                          input.value = '';
                        }
                      }}
                    >
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.value || []).map((item, idx) => (
                      <Badge key={idx} variant="outline">
                        {item}
                        <X
                          className="ml-1 h-3 w-3 cursor-pointer"
                          onClick={() => removeFromArray('nonfunctionalRequirements', idx)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <FormDescription>Security, compliance, performance needs (Press Enter or click Add)</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* === REFERENCE MATERIALS === */}
        <FormField
          control={form.control}
          name="seedUrls"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reference Documents / URLs (Optional)</FormLabel>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      className="pl-9"
                      placeholder="https://docs.example.com/requirements"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.currentTarget.value) {
                          e.preventDefault();
                          addToArray('seedUrls', e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      const input = e.currentTarget.previousElementSibling?.querySelector('input') as HTMLInputElement;
                      if (input?.value) {
                        addToArray('seedUrls', input.value);
                        input.value = '';
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(field.value || []).map((item, idx) => (
                    <Badge key={idx} variant="secondary" className="max-w-xs truncate">
                      <LinkIcon className="mr-1 h-3 w-3" />
                      {item}
                      <X
                        className="ml-1 h-3 w-3 cursor-pointer"
                        onClick={() => removeFromArray('seedUrls', idx)}
                      />
                    </Badge>
                  ))}
                </div>
              </div>
              <FormDescription>Links to requirements docs, architecture diagrams, etc.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
