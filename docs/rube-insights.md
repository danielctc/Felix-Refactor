# Insight Enrichment Service Integration

The build edge function can fold insights from the external enrichment service into the
prompt context when we generate larger reports. Operations teams can disable or tune the
behaviour entirely through configuration without redeploying code.

## When enrichment is requested

Before contacting the enrichment service the build function evaluates:

- `ENABLE_INSIGHT_ENRICHMENT` – defaults to `true`. Set to `false` (or `0`) to disable the
  enrichment path entirely.
- `INSIGHT_ENRICHMENT_MIN_CONTEXT` – minimum number of caller-supplied context items
  required before we classify the build as “large”. Defaults to `8` items.
- Available context capacity – we skip enrichment when the request already fills the
  50-item context budget because the merged insights would be discarded.

If any of the checks fail we log the reason and continue with the regular build flow.

## Calling the enrichment function

When the feature is enabled the build function invokes the `insight-enrichment` edge
function with the request’s bearer token so user context and row-level security rules are
preserved. The payload also includes:

- The resolved report type and subject string
- A light-weight summary of the first ten context items (id, title, tags)
- The authenticated user id and email (when available)

The function expects `INSIGHT_ENRICHMENT_FUNCTION_URL` to point at the deployed edge
function. If it is not set we derive the URL from `SUPABASE_URL` by swapping the hostname
for the `.functions.supabase.co` variant. Timeouts can be adjusted with
`INSIGHT_ENRICHMENT_TIMEOUT_MS` (defaults to 5000ms).

All failures (missing configuration, network errors, timeouts, non-2xx status) are logged
and treated as soft failures. The build continues with the original context items.

## Merging insights

Incoming insights are normalised into the existing context schema (id, title, excerpt,
tags, source URL, captured timestamp). We reserve slots for caller supplied context and
only append as many enrichment items as will fit within the 50-item limit. The enrichment
is summarised in the user prompt metadata section so downstream systems can audit how many
insights were merged.

Because the cache key is still derived from the original request payload we can serve
cached dashboards without contacting the enrichment service.
