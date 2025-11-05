# URL Parameter Pre-fill Documentation

The Report Wizard supports pre-filling forms via URL parameters for easy sharing and automation.

## General Parameters

All report types support these common parameters:

- `type` - Report type: `comparison`, `vendor`, `technology`, or `practice` (required)
- `name` - Report name/title

## Comparison Report Parameters

Example URL:
```
/reports/build?type=comparison&name=Cloud+Platform+Comparison&entities=AWS,GCP,Azure&dimensions=cost,performance,security&industry=technology&teamSize=enterprise
```

Parameters:
- `entities` - Comma-separated list of entities to compare
- `dimensions` - Comma-separated comparison dimensions (features, pricing, performance, security, support, integration, scalability, usability)
- `industry` - Industry context
- `teamSize` - Team size: `small`, `medium`, `large`, `enterprise`

## Vendor Report Parameters

Example URL:
```
/reports/build?type=vendor&name=Salesforce+Evaluation&vendor=Salesforce&purpose=renewal&focusAreas=product_capabilities,pricing_roi&dealStage=negotiation
```

Parameters:
- `vendor` - Vendor name
- `purpose` - Evaluation purpose: `new_purchase`, `renewal`, `competitive_intelligence`, `due_diligence`
- `focusAreas` - Comma-separated focus areas (product_capabilities, market_position, financial_health, customer_satisfaction, innovation_roadmap, pricing_roi, security_compliance, support_training)
- `dealStage` - Deal stage: `research`, `evaluation`, `negotiation`, `renewal`

## Technology Report Parameters

Example URL:
```
/reports/build?type=technology&name=Kubernetes+Evaluation&technology=Kubernetes&category=cloud_infrastructure&deployment=on_premise&compliance=soc2,iso27001
```

Parameters:
- `technology` - Technology name
- `category` - Technology category: `cloud_infrastructure`, `saas`, `development_tools`, `data_analytics`, `security`, `collaboration`
- `deployment` - Deployment model: `saas`, `on_premise`, `hybrid`, `open_source`
- `compliance` - Comma-separated compliance requirements (gdpr, hipaa, soc2, iso27001, pci_dss, fedramp)

## Practice Report Parameters

Example URL:
```
/reports/build?type=practice&name=DevOps+Transformation&practice=devops&maturity=developing&orgSize=mid_market&challenges=scalability,speed,quality&timeline=short_term
```

Parameters:
- `practice` - Practice area: `devops`, `agile`, `security`, `data_governance`, `change_management`, `cloud_migration`, `incident_management`, `quality_assurance`, `api_management`, `microservices`
- `maturity` - Maturity level: `ad_hoc`, `developing`, `defined`, `managed`, `optimized`
- `orgSize` - Organization size: `startup`, `smb`, `mid_market`, `enterprise`, `global_enterprise`
- `challenges` - Comma-separated challenges (scalability, security, compliance, productivity, cost, speed, quality, visibility, collaboration, skills)
- `timeline` - Implementation timeline: `immediate`, `short_term`, `medium_term`, `long_term`

## Usage Tips

1. **URL Encoding**: Remember to URL-encode spaces and special characters
   - Use `+` or `%20` for spaces
   - Example: `Cloud+Platform+Comparison` or `Cloud%20Platform%20Comparison`

2. **Multiple Values**: Use commas without spaces for lists
   - Good: `entities=AWS,GCP,Azure`
   - Bad: `entities=AWS, GCP, Azure`

3. **Auto-Navigation**: When a valid `type` parameter is provided, the wizard automatically:
   - Selects the report type
   - Advances to Step 1
   - Pre-fills all matching fields

4. **Partial Pre-fill**: You can provide any subset of parameters
   - The wizard will pre-fill what's available
   - Users can fill in the remaining fields manually

## Testing Examples

### Comparison Report
```
/reports/build?type=comparison&entities=Salesforce,HubSpot&dimensions=features,pricing
```

### Vendor Report
```
/reports/build?type=vendor&vendor=Microsoft&purpose=new_purchase&focusAreas=product_capabilities,security_compliance
```

### Technology Report
```
/reports/build?type=technology&technology=Snowflake&category=data_analytics&deployment=saas
```

### Practice Report
```
/reports/build?type=practice&practice=devops&maturity=developing&orgSize=enterprise
```
