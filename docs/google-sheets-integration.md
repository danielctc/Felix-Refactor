# Google Sheets Integration Guide

## Overview

The platform supports Google Sheets integration for injecting context data into reports. This allows you to prepare structured data in a spreadsheet and reference it during report generation.

## Sheet Structure

### Required Columns

Your Google Sheet should have the following columns in this exact order:

| Column | Name | Type | Required | Max Length | Description |
|--------|------|------|----------|------------|-------------|
| A | `id` | Text | Yes | 128 chars | Unique identifier for the context item |
| B | `title` | Text | Yes | 512 chars | Title or headline of the context item |
| C | `source_url` | URL | Yes | 2048 chars | Valid URL where the information was sourced |
| D | `captured_at` | DateTime | Yes | 64 chars | ISO 8601 timestamp (e.g., `2024-11-03T10:30:00Z`) |
| E | `excerpt` | Text | Yes | 5000 chars | Main content/excerpt of the context item |
| F | `tags` | Array | Yes | 32 tags max | Comma-separated tags (each tag max 64 chars) |

### Example Sheet Structure

```
| id          | title                    | source_url                  | captured_at           | excerpt                        | tags                    |
|-------------|--------------------------|-----------------------------|-----------------------|--------------------------------|-------------------------|
| ctx-001     | AWS Cost Optimization    | https://aws.amazon.com/...  | 2024-11-01T09:00:00Z  | AWS offers multiple ways...    | aws,cloud,cost          |
| ctx-002     | Azure Security Features  | https://azure.microsoft.com | 2024-11-02T14:30:00Z  | Azure provides enterprise...   | azure,security,cloud    |
| ctx-003     | GCP ML Services         | https://cloud.google.com    | 2024-11-03T10:15:00Z  | Google Cloud Platform...       | gcp,ml,ai               |
```

## Data Validation Rules

### ID
- **Format**: Alphanumeric, hyphens, underscores allowed
- **Example**: `ctx-001`, `item_123`, `doc-abc-456`
- **Max Length**: 128 characters

### Title
- **Format**: Plain text
- **Example**: "Q4 Cloud Infrastructure Analysis"
- **Max Length**: 512 characters

### Source URL
- **Format**: Valid HTTP/HTTPS URL
- **Example**: `https://example.com/article`
- **Max Length**: 2048 characters
- **Note**: Must be properly formatted URL with protocol

### Captured At
- **Format**: ISO 8601 datetime string
- **Example**: `2024-11-03T15:30:00Z` or `2024-11-03T15:30:00+00:00`
- **Max Length**: 64 characters
- **Note**: Include timezone information

### Excerpt
- **Format**: Plain text or markdown
- **Example**: "This analysis covers three major cloud providers..."
- **Max Length**: 5000 characters
- **Note**: This is the main content that will be analysed

### Tags
- **Format**: Comma-separated values
- **Example**: `aws,cloud,infrastructure,cost-optimization`
- **Max Tags**: 32 tags per item
- **Max Tag Length**: 64 characters each
- **Note**: Tags help with context categorisation and filtering

## How to Use

1. **Prepare Your Sheet**
   - Create a new Google Sheet or use an existing one
   - Add column headers in row 1: `id`, `title`, `source_url`, `captured_at`, `excerpt`, `tags`
   - Fill in your data starting from row 2

2. **Share Your Sheet**
   - Click "Share" in Google Sheets
   - Set sharing to "Anyone with the link can view"
   - Copy the share link

3. **Get the Sheet ID**
   - From the URL: `https://docs.google.com/spreadsheets/d/SHEET_ID_HERE/edit`
   - Copy the `SHEET_ID_HERE` portion
   - Alternatively, provide the full share URL - the system will extract the ID

4. **Reference in Report Builder**
   - In the advanced options of the Report Wizard
   - Paste your Sheet ID or full URL into the "Google Sheet Override" field
   - The system will fetch and validate your data during report generation

## Limits and Constraints

- **Maximum Context Items**: 50 items per sheet
- **Processing Time**: Large sheets may increase report generation time
- **Validation**: All data is validated before processing - invalid rows will be skipped with warnings

## Common Issues

### Invalid URL Format
**Error**: "Invalid source_url"
**Solution**: Ensure all URLs start with `http://` or `https://`

### Date Parsing Errors
**Error**: "Invalid captured_at timestamp"
**Solution**: Use ISO 8601 format: `YYYY-MM-DDTHH:mm:ssZ`

### Character Limits Exceeded
**Error**: "Excerpt exceeds maximum length"
**Solution**: Trim your excerpt to under 5000 characters

### Too Many Tags
**Error**: "Too many tags"
**Solution**: Limit to 32 tags per item

## Best Practices

1. **Keep IDs Simple**: Use consistent ID patterns like `ctx-001`, `ctx-002`
2. **Meaningful Titles**: Titles should be descriptive and scannable
3. **Quality Excerpts**: Focus on the most relevant information in excerpts
4. **Relevant Tags**: Use tags that align with your report objectives
5. **Fresh Timestamps**: Use recent captured_at dates for current context
6. **Test Small**: Start with 5-10 items to test your sheet structure
7. **Regular Updates**: Keep your sheet updated with latest information

## Security and Privacy

- Only publicly accessible sheets can be used
- Do not include sensitive or confidential information in public sheets
- Consider using internal hosting for sensitive data
- All data is processed according to your tenant's privacy settings

## Example Use Cases

### Vendor Comparison Research
- Collect vendor descriptions, pricing, and features
- Tag with categories: `pricing`, `features`, `support`
- Use for comprehensive vendor analysis reports

### Market Intelligence
- Aggregate news articles and press releases
- Tag with: `competitor`, `market-trend`, `regulation`
- Generate market overview reports

### Technology Evaluation
- Document technical capabilities from documentation
- Tag with: `security`, `performance`, `scalability`
- Build technology comparison reports

## Support

For issues with Google Sheets integration:
1. Verify your sheet matches the structure above
2. Check that sharing is enabled
3. Test with a smaller dataset first
4. Review error messages in report generation logs
