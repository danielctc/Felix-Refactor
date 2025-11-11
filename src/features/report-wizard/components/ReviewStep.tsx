import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Edit2, CheckCircle2 } from "lucide-react";
import type { ComparisonReportFormValues } from "../schemas/comparison.schema";
import type { VendorReportFormValues } from "../schemas/vendor.schema";
import type { TechnologyReportFormValues } from "../schemas/technology.schema";
import type { PracticeReportFormValues } from "../schemas/practice.schema";

type ReportFormValues = ComparisonReportFormValues | VendorReportFormValues | TechnologyReportFormValues | PracticeReportFormValues;

interface ReviewStepProps {
  reportType: "comparison" | "vendor" | "technology" | "practice" | "practice-agile" | "practice-devops" | "practice-security" | "practice-cloud" | "practice-data" | null;
  formValues: ReportFormValues;
  onEdit: (step: number) => void;
}

export function ReviewStep({ reportType, formValues, onEdit }: ReviewStepProps) {
  if (!reportType) return null;

  const renderValue = (value: any) => {
    if (Array.isArray(value)) {
      return value.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {value.map((item, i) => (
            <Badge key={i} variant="secondary">{item}</Badge>
          ))}
        </div>
      ) : <span className="text-muted-foreground">Not specified</span>;
    }
    if (typeof value === 'boolean') {
      return value ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : null;
    }
    if (typeof value === 'number') {
      return value.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
    }
    return value || <span className="text-muted-foreground">Not specified</span>;
  };

  const renderSection = (title: string, fields: Array<{ label: string; value: any }>, stepNumber: number) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => onEdit(stepNumber)}
          className="h-8"
        >
          <Edit2 className="h-3 w-3 mr-1" />
          Edit
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {fields.map((field, idx) => (
          <div key={idx}>
            <div className="flex items-start justify-between gap-4">
              <span className="text-sm font-medium text-muted-foreground min-w-[140px]">
                {field.label}
              </span>
              <div className="flex-1 text-sm text-right break-words">
                {renderValue(field.value)}
              </div>
            </div>
            {idx < fields.length - 1 && <Separator className="mt-3" />}
          </div>
        ))}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <Card className="bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle>Review Your Report Configuration</CardTitle>
          <CardDescription>
            Please review all details before generating your report. Click "Edit" to modify any section.
          </CardDescription>
        </CardHeader>
      </Card>

      {reportType === "comparison" && (() => {
        const values = formValues as ComparisonReportFormValues;
        return (
          <>
            {renderSection("Basic Information", [
              { label: "Report Name", value: values.reportName },
              { label: "Entities to Compare", value: values.entities },
              { label: "Comparison Dimensions", value: values.dimensions },
              { label: "Budget Range", value: values.budgetMin && values.budgetMax 
                ? `${renderValue(values.budgetMin)} - ${renderValue(values.budgetMax)}` 
                : "Not specified" 
              },
            ], 1)}

            {renderSection("Context", [
              { label: "Industry", value: values.industry },
              { label: "Team Size", value: values.teamSize },
              { label: "Timeframe", value: values.timeframe ? `${values.timeframe} days` : undefined },
              { label: "Key Questions", value: values.keyQuestions },
              { label: "Additional Context", value: values.additionalContext },
            ], 2)}

            {renderSection("Report Preferences", [
              { label: "Tone", value: typeof values.tone === 'number' ? (values.tone < 33 ? 'Simple' : values.tone > 66 ? 'Technical' : 'Balanced') : values.tone },
              { label: "Language", value: values.language },
              { label: "Confidential", value: values.isConfidential },
            ], 3)}
          </>
        );
      })()}

      {reportType === "vendor" && (() => {
        const values = formValues as VendorReportFormValues;
        return (
          <>
            {renderSection("Vendor Information", [
              { label: "Report Name", value: values.reportName },
              { label: "Vendor Name", value: values.vendorName },
              { label: "Evaluation Purpose", value: values.evaluationPurpose?.replace(/_/g, ' ') },
              { label: "Focus Areas", value: values.focusAreas },
            ], 1)}

            {renderSection("Evaluation Context", [
              { label: "Current Alternatives", value: values.currentAlternatives },
              { label: "Deal Stage", value: values.dealStage },
              { label: "Contract Value Range", value: values.contractValueMin && values.contractValueMax 
                ? `${renderValue(values.contractValueMin)} - ${renderValue(values.contractValueMax)}` 
                : "Not specified" 
              },
              { label: "Key Questions", value: values.keyQuestions },
              { label: "Additional Context", value: values.additionalContext },
            ], 2)}

            {renderSection("Report Preferences", [
              { label: "Tone", value: typeof values.tone === 'number' ? (values.tone < 33 ? 'Simple' : values.tone > 66 ? 'Technical' : 'Balanced') : values.tone },
              { label: "Confidential", value: values.isConfidential },
            ], 3)}
          </>
        );
      })()}

      {reportType === "technology" && (() => {
        const values = formValues as TechnologyReportFormValues;
        return (
          <>
            {renderSection("Technology Information", [
              { label: "Report Name", value: values.reportName },
              { label: "Technology Name", value: values.technologyName },
              { label: "Category", value: values.category },
              { label: "Deployment Model", value: values.deploymentModel?.replace(/_/g, ' ') },
            ], 1)}

            {renderSection("Requirements", [
              { label: "Integration Requirements", value: values.integrationRequirements },
              { label: "Custom Integrations", value: values.customIntegrations },
              { label: "Compliance Requirements", value: values.complianceRequirements },
              { label: "Technical Stack", value: values.technicalStack },
              { label: "Migration Required", value: values.hasMigration },
              ...(values.hasMigration ? [
                { label: "Current Solution", value: values.currentSolution },
                { label: "Data Volume", value: values.dataVolume },
                { label: "Migration Timeline", value: values.migrationTimeline },
              ] : []),
              { label: "Key Questions", value: values.keyQuestions },
              { label: "Additional Context", value: values.additionalContext },
            ], 2)}

            {renderSection("Report Preferences", [
              { label: "Tone", value: typeof values.tone === 'number' ? (values.tone < 33 ? 'Simple' : values.tone > 66 ? 'Technical' : 'Balanced') : values.tone },
              { label: "Confidential", value: values.isConfidential },
            ], 3)}
          </>
        );
      })()}

      {(reportType === "practice" || reportType?.startsWith("practice-")) && (() => {
        const values = formValues as PracticeReportFormValues;
        return (
          <>
            {renderSection("Practice Information", [
              { label: "Report Name", value: values.reportName },
              { label: "Practice Area", value: values.practiceArea },
              { label: "Maturity Level", value: values.maturityLevel },
              { label: "Organisation Size", value: values.organizationSize },
              { label: "Primary Challenges", value: values.primaryChallenges },
              { label: "Implementation Timeline", value: values.implementationTimeline },
              { label: "Success Metrics", value: values.successMetrics },
              { label: "Custom Metrics", value: values.customMetrics },
            ], 1)}

            {renderSection("Context", [
              { label: "Industry", value: values.industry },
              { label: "Team Size", value: values.teamSize },
              { label: "Key Questions", value: values.keyQuestions },
              { label: "Additional Context", value: values.additionalContext },
            ], 2)}

            {renderSection("Report Preferences", [
              { label: "Tone", value: typeof values.tone === 'number' ? (values.tone < 33 ? 'Simple' : values.tone > 66 ? 'Technical' : 'Balanced') : values.tone },
              { label: "Confidential", value: values.isConfidential },
            ], 3)}
          </>
        );
      })()}
    </div>
  );
}