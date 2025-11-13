# ChatGPT Wizard Generator Prompt

Use this prompt with ChatGPT Pro (GPT-5.1) to generate perfect wizard configurations for your report types.

## Master Prompt Template

```
You are an expert form designer creating wizard configurations for an enterprise report generation system. 

I need you to generate a complete wizard JSON configuration for a [REPORT_TYPE] report.

**Report Type Details:**
- Name: [REPORT_NAME]
- Description: [REPORT_DESCRIPTION]
- Primary Focus: [FOCUS_AREAS]

**Required Output Schema:**
The report requires these key data points to generate:
[LIST REQUIRED FIELDS FROM REPORT TYPE]

**Generate a wizard with:**
1. 6-12 fields that gather all necessary information
2. Logical field grouping into 2-4 sections
3. Appropriate field types (text, textarea, select, multiselect, checkbox, number, date)
4. Smart validation rules (min/max length, required fields, patterns)
5. Helpful descriptions and placeholders
6. Options arrays for select/multiselect fields
7. A system_prompt that will be used by the AI to generate the report based on collected data

**Output Format:**
Return ONLY valid JSON in this exact structure:

{
  "name": "Clear, Descriptive Wizard Name",
  "slug": "lowercase-kebab-case-slug",
  "description": "Brief description of what this wizard helps create",
  "wizard_type": "practice" | "technology",
  "practice_area": "practice area name" (if wizard_type is "practice"),
  "technology": "technology name" (if wizard_type is "technology"),
  "form_schema": {
    "fields": [
      {
        "id": "camelCaseFieldId",
        "label": "User-Friendly Label",
        "type": "text|textarea|select|multiselect|checkbox|number|date",
        "placeholder": "Helpful placeholder text",
        "description": "Optional help text explaining what to enter",
        "required": true,
        "validation": {
          "minLength": 3,
          "maxLength": 100,
          "pattern": "regex pattern if needed",
          "min": 1,
          "max": 100
        },
        "options": ["Option 1", "Option 2"] // for select/multiselect only
      }
    ],
    "sections": [
      {
        "id": "sectionId",
        "title": "Section Title",
        "description": "Optional section description",
        "fields": ["fieldId1", "fieldId2"]
      }
    ]
  },
  "system_prompt": "Detailed instructions for the AI on how to generate this report type. Include: 1) What the report should cover, 2) How to structure the content, 3) What analysis to perform, 4) Expected output format and length, 5) How to use each field from the form data",
  "is_active": true,
  "is_published": false
}

**Best Practices:**
- Make field IDs semantic and easy to understand
- Include validation to ensure quality input
- Group related fields into logical sections
- Provide helpful descriptions to guide users
- Use appropriate field types (don't use text for everything)
- Make the system_prompt comprehensive - it's critical for report quality
- Consider the end user's workflow and make data entry intuitive
```

## Example Usage

### For a Cloud Migration Report:

```
[Use the master prompt above and fill in:]

REPORT_TYPE: Technology Assessment
REPORT_NAME: Cloud Migration Readiness Report
REPORT_DESCRIPTION: Analyzes an organization's readiness to migrate workloads to cloud infrastructure
FOCUS_AREAS: Infrastructure assessment, cost analysis, risk evaluation, migration strategy

Required Output Schema:
- Current infrastructure inventory
- Cloud platform preferences (AWS, Azure, GCP)
- Compliance and security requirements
- Budget constraints and TCO expectations
- Timeline and phasing requirements
- Critical workload priorities
- Team skills and training needs
```

## Quick Import Steps

1. Copy the generated JSON from ChatGPT
2. Go to Admin → Custom Wizards in your app
3. Click "Import Wizard"
4. Paste the JSON
5. Click "Import & Validate"
6. Review any validation warnings
7. Test the wizard!

## Tips for Better Results

1. **Be Specific**: The more details you provide about the report type, the better the wizard
2. **Include Examples**: Show ChatGPT sample data if available
3. **Iterate**: Generate, test, refine the prompt, generate again
4. **System Prompt is Key**: The system_prompt field is what tells the AI how to generate the actual report
5. **Validation Matters**: Good validation = better data = better reports

## Troubleshooting

**If the JSON is wrapped in markdown:**
```json
{...}
```
Just copy the JSON part without the backticks.

**If validation fails:**
- Check that all required fields are present
- Ensure field IDs are camelCase
- Verify options arrays for select/multiselect fields
- Make sure slug is lowercase-kebab-case

**If the wizard doesn't capture enough data:**
- Add more specific requirements to your prompt
- List out exact data points needed
- Review the generated form_schema and ask ChatGPT to expand specific sections
