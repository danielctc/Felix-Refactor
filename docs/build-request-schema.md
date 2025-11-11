# Build Edge Function Request Schema

The `build` edge function validates incoming requests with a validation function in
`supabase/functions/build/index.ts`. 

## Report Types

The `report_type` field is **optional** and accepts any string value. Common values include:
- `technology` - Technical evaluation reports
- `practice` - Practice and methodology assessments  
- `comparison` - Comparative analysis reports
- `vendor` - Vendor evaluation reports
- Or any custom type name

The system has moved away from strict enum validation to support flexible report categorisation.

## Included Sections

When regenerating reports, you can specify which sections to include using `included_sections`. 
Valid section names include:

**Core Sections:**
- `hero` - Report header and executive summary
- `kpis` - Key performance indicators
- `learn` - Innovation and learning insights
- `adoption_and_demand` - Market adoption analysis and benchmarking

**Analysis Sections:**
- `risk_and_remedy` - Security risks, vulnerabilities (KEV/CVE), and mitigation
- `deployments` - Deployment patterns and examples
- `value_levers` - Business value and cost-benefit analysis
- `costs` - Cost breakdown and TCO analysis
- `skills` - Required skills and team capabilities
- `sentiment` - Community and user sentiment analysis

**Ecosystem Sections:**
- `tools_and_alternatives` - Related tools and alternatives
- `partners` - Strategic partners and integrations
- `demo_availability` - Demo access information
- `pilot_or_eval_plan` - Evaluation planning guidance
- `actions_next_30d` - Recommended next steps

## Rebuild Parameter

Set `rebuild: true` to bypass cache and force regeneration of an existing report. This will:
1. Delete old progress records
2. Regenerate all content from scratch
3. Apply any new customisation options

## Example Request

```json
{
  "slug": "technology-ibm-power-1762568511585",
  "subject": "IBM Power Technology Evaluation", 
  "rebuild": true,
  "report_type": "technology",
  "detail_level": "comprehensive",
  "included_sections": [
    "hero",
    "kpis",
    "learn",
    "adoption_and_demand",
    "risk_and_remedy",
    "costs",
    "partners"
  ]
}
```
