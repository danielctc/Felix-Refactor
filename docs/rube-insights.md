# Rube Insight Ingestion

The build edge function can now fold Rube MCP insights into the prompt context when
we generate larger reports. This behaviour is controlled entirely through
configuration so operations teams can disable or tune it without redeploying code.

## When Rube is contacted

The function evaluates the following conditions before it attempts to call the
`rube-mcp` edge function:

- `ENABLE_RUBE_INSIGHTS` – defaults to `true`. Set to `false` (or `0`) to disable
  the enrichment path entirely.
- `RUBE_INSIGHTS_MIN_CONTEXT` – minimum number of context items supplied in the
  request before we consider the build “large”. Defaults to `8` items.
- Available context capacity – we never fetch Rube insights when the request
  already fills the 50-item context budget because the merged insights would be
  discarded.

If any of the checks fail we log the reason and continue with the regular build
flow.

## Calling the `rube-mcp` function

When the feature is enabled the build function calls `rube-mcp` with the
request’s bearer token so user context and row-level security rules are preserved.
We also pass:

- The subject string and resolved report type
- A light-weight summary of the first ten request context items (id, title,
  tags)
- The authenticated user id and email (when available)

The function expects `RUBE_MCP_FUNCTION_URL` to point at the deployed edge
function. If it is not set we derive the URL from `SUPABASE_URL` by swapping the
hostname for the `.functions.supabase.co` variant. Timeouts can be adjusted with
`RUBE_INSIGHTS_TIMEOUT_MS` (defaults to 5000ms).

All failures (missing configuration, network errors, timeouts, non-2xx status)
are logged and treated as soft failures. The build continues with the original
context items.

## Merging insights

Rube insights are normalised into the existing context schema (id, title,
excerpt, tags, source URL, captured timestamp). We reserve slots for caller
supplied context and only append as many Rube items as will fit within the
50-item limit. The enrichment is summarised in the user prompt metadata section
so downstream systems can audit how many insights were merged.

Because the cache key is still derived from the original request payload we can
serve cached dashboards without contacting Rube.
