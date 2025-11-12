# Onboarding New Custom Wizard Flows

This guide explains how to add new custom wizard flows to the platform, making them accessible from the dashboard as Quick Start Templates.

## Overview

The system connects two main tables:
- `custom_wizards` - Stores wizard configurations (form schemas, prompts)
- `quick_start_templates` - Dashboard cards that can launch wizards

## Step-by-Step Process

### 1. Create the Custom Wizard

Add your wizard to the `custom_wizards` table with complete configuration:

```sql
INSERT INTO custom_wizards (
  name,
  slug,
  description,
  wizard_type,
  practice_area,
  technology,
  form_schema,
  system_prompt,
  is_active,
  is_published
) VALUES (
  'Your Wizard Name',
  'your-wizard-slug',
  'Detailed description of what this wizard does',
  'practice', -- or 'technology', 'vendor'
  'cloud', -- if practice_area applies
  NULL, -- or technology name if applies
  '{
    "sections": [...],
    "fields": [...]
  }'::jsonb,
  'Generate a report analyzing {{field1}} and {{field2}}...',
  true,
  true
);
```

### 2. Create Quick Start Template

Link the wizard to a dashboard card:

```sql
-- Get the wizard ID first
DO $$
DECLARE
  wizard_id UUID;
BEGIN
  SELECT id INTO wizard_id
  FROM custom_wizards
  WHERE slug = 'your-wizard-slug'
  LIMIT 1;

  -- Create the template
  INSERT INTO quick_start_templates (
    title,
    description,
    type_label,
    icon_name,
    params,
    wizard_id,
    is_featured,
    featured_order,
    is_active,
    coming_soon
  ) VALUES (
    'Dashboard Card Title',
    'Brief description shown on card',
    'Practice • Category',
    'CloudCog', -- Lucide icon name
    jsonb_build_object('wizardId', wizard_id),
    wizard_id,
    true, -- Show in featured section
    10, -- Display order
    true,
    false
  );
END $$;
```

### 3. Test the Flow

1. Navigate to dashboard (`/`)
2. Verify card appears in Quick Start Templates
3. Click card → should navigate to `/reports/build?wizardId=xxx`
4. Fill out wizard form
5. Generate report
6. Verify components render correctly

## Form Schema Structure

```json
{
  "sections": [
    {
      "id": "basics",
      "title": "Section Title",
      "description": "Section description"
    }
  ],
  "fields": [
    {
      "id": "fieldName",
      "section": "basics",
      "type": "text", // or "textarea", "select", "checkbox", "number"
      "label": "Field Label",
      "placeholder": "Placeholder text",
      "required": true,
      "options": [{"value": "val", "label": "Label"}] // for select/checkbox
    }
  ]
}
```

## System Prompt Variables

Use `{{fieldId}}` syntax to reference form fields:

```
Generate a {{reportType}} report analyzing {{technology}} 
for {{organizationSize}} with focus on {{primaryChallenges}}.
```

## Available Icons

Common Lucide icons:
- CloudCog, Cloud, CloudUpload
- Building2, Container, Database
- Code, GitBranch, Network
- Shield, ShieldCheck, Lock
- Workflow, Settings, Zap
- TrendingUp, BarChart, LineChart

## Admin Interface

- **View Wizards**: `/admin/custom-wizards`
- **View Templates**: `/admin/quick-start-templates`
- **Edit**: Use the admin UI to modify wizards and templates

## Architecture

```
Dashboard Card Click
    ↓
/reports/build?wizardId=xxx
    ↓
DynamicWizardForm renders from schema
    ↓
User fills form
    ↓
Build edge function with wizard_id + form_data
    ↓
AI processes with system_prompt + variables
    ↓
Report generated with custom components
```

## Best Practices

1. **Keep forms focused** - 10-20 fields maximum
2. **Use sections** - Group related fields
3. **Clear labels** - Users should understand each field
4. **Helpful descriptions** - Add context where needed
5. **Sensible defaults** - Pre-fill when possible
6. **Test thoroughly** - Generate sample reports

## Troubleshooting

**Card doesn't appear**: Check `is_active` and `wizard_id` are set correctly

**Form doesn't load**: Verify wizard `is_published` is true

**Report fails**: Check system_prompt uses correct field IDs

**Wrong data**: Ensure field_mapping matches schema field IDs
