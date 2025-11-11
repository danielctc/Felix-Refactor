# Report Form Customization Guide

> Complete documentation for creating and customizing report forms in the Report Wizard

## Table of Contents
1. [Overview](#overview)
2. [Form Structure](#form-structure)
3. [Required Fields](#required-fields)
4. [Schema Definition](#schema-definition)
5. [UI Components](#ui-components)
6. [Validation Rules](#validation-rules)
7. [Integration Points](#integration-points)
8. [Best Practices](#best-practices)

---

## Overview

This project uses a multi-step wizard pattern for report creation. All report forms follow a consistent 3-step structure:
- **Step 1**: Core information and privacy settings
- **Step 2**: Context and requirements
- **Step 3**: Customization options (using `SimpleCustomization` component)

### Existing Report Types
- `VendorReportForm` - Vendor evaluation reports
- `PracticeReportForm` - Practice area implementation guides
- `TechnologyReportForm` - Technology evaluation reports
- `ComparisonReportForm` - Side-by-side entity comparisons
- `AgileWizardForm` - Specialized agile adoption reports

---

## Form Structure

### TypeScript Interface Template

```typescript
interface NewReportFormProps {
  form: UseFormReturn<NewReportFormValues>;
  currentStep: number;  // 1, 2, or 3
}

export function NewReportForm({ form, currentStep }: NewReportFormProps) {
  // Step 1: Core information
  if (currentStep === 1) {
    return <Card>{ /* Step 1 fields */ }</Card>;
  }
  
  // Step 2: Context & requirements
  if (currentStep === 2) {
    return <Card>{ /* Step 2 fields */ }</Card>;
  }
  
  // Step 3: Customization (standard component)
  if (currentStep === 3) {
    return <SimpleCustomization form={form} />;
  }
  
  return null;
}
```

---

## Required Fields

### Step 1 - Core Information (REQUIRED)

All report forms **must** include these fields in Step 1:

#### 1. Report Name
```typescript
<FormField
  control={form.control}
  name="reportName"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Report Name</FormLabel>
      <FormControl>
        <Input placeholder="e.g., Example Report 2024" {...field} />
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>
```

#### 2. Privacy Toggle (MANDATORY)
```typescript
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
```

#### 3. Primary Entity/Focus
This varies by report type but is always required:
- Vendor reports: `vendorName`
- Practice reports: `practiceArea`
- Technology reports: `technologyName`
- Comparison reports: `entities` (array)

---

## Schema Definition

### Zod Schema Template

```typescript
import { z } from "zod";

export const newReportSchema = z.object({
  // === REQUIRED FIELDS ===
  reportName: z.string().min(3, "Name must be at least 3 characters"),
  isConfidential: z.boolean().default(false),
  primaryEntity: z.string().min(1, "Required field"),
  
  // === STEP 2 FIELDS (Optional) ===
  industry: z.string().optional(),
  teamSize: z.number().optional(),
  keyQuestions: z.string().optional(),
  additionalContext: z.string().optional(),
  
  // === STEP 3 CUSTOMIZATION (Standard) ===
  maximumDetail: z.boolean().default(false),
  detailLevel: z.enum(["brief", "balanced", "comprehensive"]).default("balanced"),
  audience: z.enum(["technical", "business", "executive"]).default("business"),
  theme: z.enum(["default", "professional", "vibrant"]).default("default"),
  
  // === DISPLAY PREFERENCES ===
  themeMode: z.enum(["light", "dark"]).default("dark"),
  tone: z.string().default("professional"),
  language: z.string().default("English"),
  timeframe: z.string().default("90"),
  
  // === MEDIA (Admin only) ===
  videoUrl: z.string().optional(),
  
  // === ADVANCED ===
  includedSections: z.array(z.string()).optional(),
});

export type NewReportFormValues = z.infer<typeof newReportSchema>;
```

### Schema Best Practices

1. **Always include `isConfidential`** - Added in Step 1, defaults to `false`
2. **Use descriptive error messages** - Help users understand validation failures
3. **Set sensible defaults** - Reduce user friction with `.default()` values
4. **Array validation** - Use `.min()` and `.max()` for multi-select fields
5. **Optional fields** - Use `.optional()` for non-required inputs

---

## UI Components

### Input Components by Use Case

#### Text Input
```typescript
<Input placeholder="e.g., Salesforce" {...field} />
```

#### Text Area (Multi-line)
```typescript
<Textarea
  placeholder="Describe your requirements..."
  className="min-h-[80px]"
  {...field}
/>
```

#### Number Input
```typescript
<Input
  type="number"
  placeholder="e.g., 50"
  {...field}
  onChange={(e) => field.onChange(e.target.valueAsNumber)}
/>
```

#### Single Select (Radio Group)
```typescript
<RadioGroup
  onValueChange={field.onChange}
  value={field.value}
  className="space-y-3"
>
  {OPTIONS.map((option) => (
    <div key={option.value} className="flex items-start space-x-3 rounded-md border p-4">
      <RadioGroupItem value={option.value} />
      <div className="space-y-1">
        <Label className="font-medium">{option.label}</Label>
        <p className="text-sm text-muted-foreground">{option.description}</p>
      </div>
    </div>
  ))}
</RadioGroup>
```

#### Multi-Select (Checkboxes)
```typescript
<div className="grid grid-cols-2 gap-3">
  {OPTIONS.map((option) => (
    <FormField
      key={option.value}
      control={form.control}
      name="selectedOptions"
      render={({ field }) => (
        <FormItem className="flex items-center space-x-2 space-y-0">
          <FormControl>
            <Checkbox
              checked={field.value?.includes(option.value)}
              onCheckedChange={(checked) => {
                const current = field.value || [];
                const updated = checked
                  ? [...current, option.value]
                  : current.filter((v) => v !== option.value);
                field.onChange(updated);
              }}
            />
          </FormControl>
          <FormLabel className="font-normal cursor-pointer">
            {option.label}
          </FormLabel>
        </FormItem>
      )}
    />
  ))}
</div>
```

#### Dropdown Select
```typescript
<Select onValueChange={field.onChange} value={field.value}>
  <FormControl>
    <SelectTrigger>
      <SelectValue placeholder="Select option" />
    </SelectTrigger>
  </FormControl>
  <SelectContent>
    {OPTIONS.map((option) => (
      <SelectItem key={option.value} value={option.value}>
        <div>
          <div className="font-medium">{option.label}</div>
          <div className="text-sm text-muted-foreground">{option.description}</div>
        </div>
      </SelectItem>
    ))}
  </SelectContent>
</Select>
```

#### Boolean Toggle (Switch)
```typescript
<FormItem className="flex items-center justify-between space-y-0 rounded-lg border p-4">
  <div className="space-y-0.5">
    <FormLabel className="text-base">Feature Name</FormLabel>
    <FormDescription>Description of what this toggle does</FormDescription>
  </div>
  <FormControl>
    <Switch
      checked={field.value}
      onCheckedChange={field.onChange}
    />
  </FormControl>
</FormItem>
```

#### Entity Combobox (Searchable Multi-Select)
```typescript
<EntityCombobox
  value={field.value || []}
  onChange={field.onChange}
  suggestions={["Option 1", "Option 2", "Option 3"]}
  placeholder="Type to search or add custom..."
  maxItems={5}
/>
```

---

## Validation Rules

### String Validation
```typescript
// Required with minimum length
reportName: z.string().min(3, "Name must be at least 3 characters")

// Optional string
description: z.string().optional()

// Email validation
email: z.string().email("Invalid email address")

// URL validation
websiteUrl: z.string().url("Must be a valid URL").optional()
```

### Number Validation
```typescript
// Required number with range
teamSize: z.number().min(1).max(100)

// Optional number
budget: z.number().optional()
```

### Array Validation
```typescript
// Required array with min/max items
focusAreas: z.array(z.string()).min(1, "Select at least 1").max(5, "Select at most 5")

// Optional array
tags: z.array(z.string()).optional()
```

### Enum Validation
```typescript
// Required enum
maturityLevel: z.enum(["exploring", "adopting", "scaling", "optimizing"])

// Optional enum with default
theme: z.enum(["default", "professional", "vibrant"]).default("default")
```

### Boolean Validation
```typescript
// Boolean with default
isConfidential: z.boolean().default(false)
```

---

## Integration Points

### Partner/Vendor Integration
```typescript
import { usePartners } from "@/features/partners/hooks";

const { data: partners } = usePartners();
const partnerNames = partners?.map((p) => p.name) || [];

// Use in EntityCombobox or Select
<EntityCombobox
  value={field.value || []}
  onChange={field.onChange}
  suggestions={partnerNames}
  placeholder="Select vendors..."
/>
```

### Admin Features
```typescript
import { useDashboardAuth } from "@/components/DashboardLayout";

const { isAdmin } = useDashboardAuth();

// Conditionally render admin-only features
{isAdmin && (
  <VideoUpload
    value={form.watch("videoUrl")}
    onChange={(url) => form.setValue("videoUrl", url)}
  />
)}
```

### Form Persistence (Auto-save)
```typescript
import { useFormPersistence } from "../hooks/useFormPersistence";

// In parent component
useFormPersistence(form, "vendor-report-form");
```

### URL Prefill
```typescript
import { useUrlPrefill } from "../hooks/useUrlPrefill";

// In parent component
useUrlPrefill(form, "vendor");
```

### Smart Defaults
```typescript
import { useSmartDefaults } from "../hooks/useSmartDefaults";

// In parent component
useSmartDefaults(form);
```

---

## Best Practices

### 1. Design System Compliance
- Always use semantic tokens from `index.css` and `tailwind.config.ts`
- Use HSL color values only
- Never use direct colors like `text-white`, `bg-black`
- Leverage design system tokens: `--background`, `--foreground`, `--primary`, etc.

### 2. Accessibility
- Always use `FormLabel` for inputs
- Add `FormDescription` for helpful hints
- Use proper ARIA attributes (handled by shadcn components)
- Ensure keyboard navigation works

### 3. User Experience
- Group related fields visually (use `Card` components)
- Provide placeholder text with examples
- Show validation errors inline with `FormMessage`
- Use grid layouts for pairs of fields: `<div className="grid grid-cols-2 gap-4">`

### 4. Performance
- Lazy load heavy components
- Use `React.memo` for expensive computations
- Debounce search/filter inputs

### 5. Error Handling
```typescript
<FormMessage />  // Automatically displays field errors
```

### 6. Consistent Spacing
```typescript
<CardContent className="space-y-6">  // Standard spacing between sections
  <FormItem>...</FormItem>
  <FormItem>...</FormItem>
</CardContent>
```

### 7. Field Dependencies
```typescript
// Show fields conditionally based on other field values
{form.watch("hasMigration") && (
  <div className="space-y-4 ml-4 border-l-2 pl-4">
    {/* Migration-specific fields */}
  </div>
)}
```

---

## Step 3 - Standard Customization Component

**DO NOT recreate this**. Step 3 always uses the existing `SimpleCustomization` component:

```typescript
if (currentStep === 3) {
  return <SimpleCustomization form={form} />;
}
```

This automatically provides:
- ✅ Maximum Detail Mode toggle
- ✅ Detail Level selector (brief/balanced/comprehensive)
- ✅ Target Audience (technical/business/executive)
- ✅ Visual Theme (default/professional/vibrant)
- ✅ Video upload (admin only)

---

## Creating a New Report Form

### Checklist

1. **Create Schema** (`src/features/report-wizard/schemas/[type].schema.ts`)
   - [ ] Include `isConfidential: z.boolean().default(false)`
   - [ ] Define all required and optional fields
   - [ ] Add validation rules with clear error messages
   - [ ] Export type from schema

2. **Create Form Component** (`src/features/report-wizard/forms/[Type]ReportForm.tsx`)
   - [ ] Import necessary UI components
   - [ ] Import `Switch` from `@/components/ui/switch`
   - [ ] Implement Step 1 with `reportName`, `isConfidential`, and primary entity
   - [ ] Implement Step 2 with context fields
   - [ ] Use `<SimpleCustomization form={form} />` for Step 3

3. **Add Constants** (in schema file)
   ```typescript
   export const OPTIONS_CONSTANT = [
     { value: "option1", label: "Option 1", description: "Description" },
     // ...
   ];
   ```

4. **Export from Index** (`src/features/report-wizard/index.ts`)
   ```typescript
   export { NewReportForm } from "./forms/NewReportForm";
   export * from "./schemas/new.schema";
   ```

5. **Integrate in Wizard** (`src/pages/ReportWizard.tsx`)
   - Add to report type selector
   - Add to form switch statement
   - Configure prompt builder

---

## Common Patterns

### Grid Layout for Pairs
```typescript
<div className="grid grid-cols-2 gap-4">
  <FormField name="minValue">...</FormField>
  <FormField name="maxValue">...</FormField>
</div>
```

### Hover Effects on Selectable Items
```typescript
className="rounded-md border p-4 hover:bg-muted/50"
```

### Section Dividers
```typescript
<div className="border-t pt-6">
  {/* New section */}
</div>
```

### Conditional Field Groups
```typescript
{form.watch("showAdvanced") && (
  <div className="space-y-4 ml-4 border-l-2 pl-4">
    {/* Nested fields */}
  </div>
)}
```

---

## Example: Complete Step 1 Implementation

```typescript
if (currentStep === 1) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Report Details</CardTitle>
        <CardDescription>
          Provide basic information about your report
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Report Name - REQUIRED */}
        <FormField
          control={form.control}
          name="reportName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Report Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Q4 Analysis 2024" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Privacy Toggle - REQUIRED */}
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

        {/* Primary Entity - REQUIRED */}
        <FormField
          control={form.control}
          name="entityName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Entity Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Technology X" {...field} />
              </FormControl>
              <FormDescription>
                The main subject of this report
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </CardContent>
    </Card>
  );
}
```

---

## Troubleshooting

### Common Issues

**Problem**: Form validation failing silently
- **Solution**: Check that schema field names match form field names exactly

**Problem**: Default values not applying
- **Solution**: Ensure defaults are set in both schema (`.default()`) and form initialization

**Problem**: Switch not working
- **Solution**: Verify import from `@/components/ui/switch` and use `checked`/`onCheckedChange` props

**Problem**: EntityCombobox not showing suggestions
- **Solution**: Ensure `suggestions` prop is an array of strings, not objects

---

## Additional Resources

- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [React Hook Form Documentation](https://react-hook-form.com/)
- [Zod Validation Documentation](https://zod.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/)

---

## Version History

- **v1.0** - Initial documentation with privacy toggle requirement
- Added comprehensive UI component patterns
- Added validation rules and best practices
