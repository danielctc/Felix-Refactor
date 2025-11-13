import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, XCircle, Info } from "lucide-react";

interface ValidationIssue {
  level: "error" | "warning" | "info";
  message: string;
  field?: string;
}

interface WizardValidatorProps {
  wizardData: any;
  reportTypeSchema?: any;
}

export function WizardValidator({ wizardData, reportTypeSchema }: WizardValidatorProps) {
  const issues: ValidationIssue[] = [];

  // Basic structure validation
  if (!wizardData.name) {
    issues.push({ level: "error", message: "Missing 'name' field" });
  }
  if (!wizardData.slug) {
    issues.push({ level: "error", message: "Missing 'slug' field" });
  } else if (!/^[a-z0-9-]+$/.test(wizardData.slug)) {
    issues.push({ level: "error", message: "Slug must be lowercase with hyphens only", field: "slug" });
  }
  
  if (!wizardData.wizard_type) {
    issues.push({ level: "error", message: "Missing 'wizard_type' field" });
  } else if (!["practice", "technology"].includes(wizardData.wizard_type)) {
    issues.push({ level: "error", message: "wizard_type must be 'practice' or 'technology'", field: "wizard_type" });
  }

  // Form schema validation
  if (!wizardData.form_schema) {
    issues.push({ level: "error", message: "Missing 'form_schema'" });
  } else {
    const schema = wizardData.form_schema;
    
    if (!schema.fields || !Array.isArray(schema.fields)) {
      issues.push({ level: "error", message: "form_schema must have 'fields' array" });
    } else {
      // Validate field structure
      schema.fields.forEach((field: any, index: number) => {
        if (!field.id) {
          issues.push({ level: "error", message: `Field ${index + 1} missing 'id'`, field: `fields[${index}]` });
        } else if (!/^[a-z][a-zA-Z0-9]*$/.test(field.id)) {
          issues.push({ level: "warning", message: `Field '${field.id}' should be camelCase`, field: field.id });
        }
        
        if (!field.label) {
          issues.push({ level: "error", message: `Field '${field.id}' missing 'label'`, field: field.id });
        }
        
        if (!field.type) {
          issues.push({ level: "error", message: `Field '${field.id}' missing 'type'`, field: field.id });
        } else {
          const validTypes = ["text", "textarea", "select", "multiselect", "checkbox", "number", "date"];
          if (!validTypes.includes(field.type)) {
            issues.push({ level: "error", message: `Field '${field.id}' has invalid type '${field.type}'`, field: field.id });
          }
          
          // Check for options on select/multiselect
          if (["select", "multiselect"].includes(field.type) && (!field.options || field.options.length === 0)) {
            issues.push({ level: "error", message: `Field '${field.id}' needs 'options' array`, field: field.id });
          }
        }
        
        if (!field.placeholder) {
          issues.push({ level: "info", message: `Field '${field.id}' missing helpful placeholder`, field: field.id });
        }
      });

      // Check for sections
      if (!schema.sections || schema.sections.length === 0) {
        issues.push({ level: "warning", message: "No sections defined - consider grouping fields logically" });
      } else {
        // Validate section references
        const fieldIds = new Set(schema.fields.map((f: any) => f.id));
        schema.sections.forEach((section: any, index: number) => {
          if (!section.id) {
            issues.push({ level: "error", message: `Section ${index + 1} missing 'id'` });
          }
          if (!section.title) {
            issues.push({ level: "error", message: `Section '${section.id}' missing 'title'` });
          }
          if (!section.fields || section.fields.length === 0) {
            issues.push({ level: "warning", message: `Section '${section.id}' has no fields` });
          } else {
            section.fields.forEach((fieldId: string) => {
              if (!fieldIds.has(fieldId)) {
                issues.push({ level: "error", message: `Section '${section.id}' references unknown field '${fieldId}'` });
              }
            });
          }
        });
      }
    }
  }

  // System prompt validation
  if (!wizardData.system_prompt) {
    issues.push({ level: "warning", message: "Missing 'system_prompt' - report generation may not work optimally" });
  } else if (wizardData.system_prompt.length < 100) {
    issues.push({ level: "warning", message: "system_prompt is very short - consider making it more detailed" });
  }

  // Report type schema matching (if provided)
  if (reportTypeSchema && wizardData.form_schema?.fields) {
    const requiredFields = reportTypeSchema.required_fields || [];
    const wizardFieldIds = wizardData.form_schema.fields.map((f: any) => f.id);
    
    requiredFields.forEach((requiredField: string) => {
      if (!wizardFieldIds.includes(requiredField)) {
        issues.push({ 
          level: "warning", 
          message: `Report type expects field '${requiredField}' but it's not in the wizard`,
          field: requiredField
        });
      }
    });
  }

  const errorCount = issues.filter(i => i.level === "error").length;
  const warningCount = issues.filter(i => i.level === "warning").length;
  const infoCount = issues.filter(i => i.level === "info").length;

  return (
    <div className="space-y-4">
      {errorCount === 0 && warningCount === 0 && infoCount === 0 ? (
        <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            Wizard validation passed! No issues found.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="flex gap-2 items-center">
            {errorCount > 0 && (
              <Badge variant="destructive" className="gap-1">
                <XCircle className="h-3 w-3" />
                {errorCount} {errorCount === 1 ? "Error" : "Errors"}
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="secondary" className="gap-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                <AlertTriangle className="h-3 w-3" />
                {warningCount} {warningCount === 1 ? "Warning" : "Warnings"}
              </Badge>
            )}
            {infoCount > 0 && (
              <Badge variant="outline" className="gap-1">
                <Info className="h-3 w-3" />
                {infoCount} {infoCount === 1 ? "Suggestion" : "Suggestions"}
              </Badge>
            )}
          </div>

          <Card className="p-4">
            <div className="space-y-2">
              {issues.map((issue, index) => (
                <div
                  key={index}
                  className={`flex items-start gap-2 text-sm ${
                    issue.level === "error"
                      ? "text-red-700 dark:text-red-300"
                      : issue.level === "warning"
                      ? "text-yellow-700 dark:text-yellow-300"
                      : "text-blue-700 dark:text-blue-300"
                  }`}
                >
                  {issue.level === "error" && <XCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  {issue.level === "warning" && <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  {issue.level === "info" && <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />}
                  <div>
                    {issue.field && <span className="font-mono font-semibold">{issue.field}: </span>}
                    {issue.message}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
