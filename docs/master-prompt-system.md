# Master Prompt System

## Overview

The build edge function now supports an enhanced variable substitution system that allows you to create flexible master prompts with dynamic values injected at runtime. You can manage these prompts through the **Admin → Master Prompts** interface.

## Admin Interface

Access the Master Prompt Manager at `/admin/prompts` where you can:
- **View existing prompts**: Browse all master prompts with their scope, type, and status
- **Create new prompts**: Build new master prompts with variable placeholders
- **Edit prompts**: Update prompt content while maintaining version history
- **Preview substitution**: See how variables will be replaced with sample data
- **View available variables**: Reference guide for all supported placeholders

## Available Variables

### Environment Variables
- `{{LOGIN_URL}}` - The login URL for your application
- `{{HERO_IMAGE_URL}}` - The hero image URL

### Design Tokens (Colors - HSL Format)
These values come from the `design_tokens` table and allow your reports to match your brand colors:
- `{{PRIMARY_COLOR}}` - Primary brand color (default: `221 83% 53%`)
- `{{SECONDARY_COLOR}}` - Secondary color (default: `220 13% 95%`)
- `{{ACCENT_COLOR}}` - Accent color (default: `210 100% 95%`)
- `{{SUCCESS_COLOR}}` - Success/positive indicator (default: `142 71% 45%`)
- `{{WARNING_COLOR}}` - Warning indicator (default: `38 92% 50%`)
- `{{DANGER_COLOR}}` - Danger/error indicator (default: `0 84% 60%`)
- `{{MUTED_COLOR}}` - Muted/subtle color (default: `220 13% 95%`)

### Design Tokens (Typography)
- `{{BRAND_FONT}}` - Primary sans-serif font family
- `{{HEADING_FONT}}` - Font family for headings
- `{{MONO_FONT}}` - Monospace font family for code

### Report Metadata
These are dynamically generated from the report request:
- `{{REPORT_TITLE}}` - Auto-generated title from slug (e.g., "ITIL IT Manager 12 Months")
- `{{REPORT_SLUG}}` - The URL slug for the report (e.g., "itil-it-manager-12-months")
- `{{REPORT_TYPE}}` - The type of report (e.g., "comparison", "vendor", "technology")
- `{{SUBJECT}}` - The subject provided in the build request
- `{{COMPARISON_ITEMS}}` - Comma-separated list of items being compared (from context titles)
- `{{CONTEXT_COUNT}}` - Number of context items provided

### Localization (CRITICAL)
**All reports MUST use UK English spelling and £ for currency:**
- `{{CURRENCY}}` - Always `£` (pound sterling symbol)
- `{{LOCALE}}` - Always `en-GB` for UK English formatting

**UK English Requirements:**
- Use UK spelling: "optimise", "colour", "analyse", "realise", "organisation"
- Use UK date formats: DD/MM/YYYY
- All monetary values must display with `£` prefix (e.g., "£1,250.00")
- Number formatting: Use commas for thousands (e.g., "1,250" not "1250")

### Chart Requirements
- `{{CHART_REQUIREMENTS}}` - Fetched from the `chart_requirements` table based on `report_type`

## Example Master Prompt

Here's an example of how to use these variables in your ChatGPT master prompt:

```
You are creating a {{REPORT_TYPE}} report titled "{{REPORT_TITLE}}" for the subject: {{SUBJECT}}.

CRITICAL LOCALIZATION:
- ALL text must use UK English spelling ({{LOCALE}})
- ALL costs must display with {{CURRENCY}} symbol
- Examples: "optimise", "colour", "analyse", "£1,250.00"

Brand Guidelines:
- Use hsl({{PRIMARY_COLOR}}) for primary brand elements
- Use {{BRAND_FONT}} for body text
- Use {{HEADING_FONT}} for all headings
- Highlight key metrics with hsl({{SUCCESS_COLOR}}) for positive trends
- Use hsl({{WARNING_COLOR}}) for items requiring attention

Report Requirements:
- Include comparison of: {{COMPARISON_ITEMS}}
- You have {{CONTEXT_COUNT}} context items to analyse
- Report should be accessible at: /d/{{REPORT_SLUG}}

{{CHART_REQUIREMENTS}}

[Rest of your detailed prompt instructions...]
```

## How It Works

1. **Prompt Storage**: Your master prompt is stored in the `prompt` table with appropriate `scope` and `type`
2. **Variable Substitution**: When a report is built, the system:
   - Fetches design tokens from `design_tokens` table
   - Fetches chart requirements from `chart_requirements` table (if report type matches)
   - Extracts metadata from the build request
   - Replaces all `{{VARIABLE}}` placeholders with actual values
3. **API Call**: The final substituted prompt is sent to the Thesys API

## Managing Chart Requirements

Chart requirements are stored in the `chart_requirements` table and can be customized per report type:

```sql
-- View existing chart requirements
SELECT * FROM chart_requirements WHERE is_active = true;

-- Add custom chart requirements for a new report type
INSERT INTO chart_requirements (report_type, requirements, is_active)
VALUES ('vendor', 'Your custom chart instructions here...', true);

-- Update existing requirements
UPDATE chart_requirements 
SET requirements = 'Updated instructions...'
WHERE report_type = 'comparison';
```

## Managing Design Tokens

Design tokens are stored in the `design_tokens` table:

```sql
-- View current design tokens
SELECT * FROM design_tokens WHERE name = 'default';

-- Update design tokens (via admin UI or SQL)
UPDATE design_tokens 
SET tokens = jsonb_set(
  tokens, 
  '{colors,light,primary}', 
  '"240 80% 60%"'
)
WHERE name = 'default';
```

## Testing Your Master Prompt

1. Create your master prompt in ChatGPT with placeholders
2. Store it in the `prompt` table (via admin UI)
3. Trigger a report build via the UI or API
4. Check the generated report to verify:
   - Colors match your design tokens
   - Typography matches your font settings
   - Charts are appropriate for the report type
   - All metadata is correctly populated

## Best Practices

1. **Use Semantic Variables**: Prefer `{{PRIMARY_COLOR}}` over hardcoded values
2. **Enforce UK English**: Always include localization requirements at the top of your prompt using `{{CURRENCY}}` and `{{LOCALE}}`
3. **Test with Different Report Types**: Ensure your prompt works across vendor, technology, practice, and comparison reports
4. **Keep Chart Requirements Modular**: Store different chart instructions per report type
5. **Version Your Prompts**: Use the `version` field in the `prompt` table to track changes
6. **Leverage Context**: Use `{{COMPARISON_ITEMS}}` and `{{CONTEXT_COUNT}}` to make your prompt context-aware
7. **Quality Check for UK English**: Verify all generated reports use UK spelling (optimise, colour, realise) and £ for costs

## Troubleshooting

- **Variables not substituting?** Check that the variable name matches exactly (case-sensitive)
- **Colors not working?** Ensure HSL format is correct: `hsl(221 83% 53%)`
- **Charts not showing?** Verify `chart_requirements` table has active entry for your report type
- **Design tokens missing?** Check that `design_tokens` table has a row with `name = 'default'`
