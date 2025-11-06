# Insight Service Access Notes

The Canvas Lens tooling now communicates with the enrichment service through a managed
HTTPS endpoint rather than a locally installed CLI or MCP server. Attempting to call
legacy binaries such as the retired CLI shim (for example, `observability-cli --help`) will fail because the new architecture no longer
ships a workstation executable.

## How to connect

1. Use the built-in enrichment client in the Canvas Lens admin area or any HTTP client
   that can issue authenticated requests.
2. Point the client at the workspace-specific enrichment endpoint published in the
   deployment runbook. Requests must include the Supabase access token so row-level
   security continues to apply.
3. Submit the control frame JSON in the request body. The service orchestrates the
   allowed tools (search, crawl, sentiment, etc.) and streams the structured report payload
   back to the caller.

## Why the old CLI calls fail

- The previous investigation only attempted to locate a standalone executable or Python
  entry point.
- In the managed model, those binaries are deprecated—clients communicate with the hosted
  service instead.
- As a result, `command not found` reflects the absence of the retired shim, not an outage
  of the enrichment capability.

## Next steps

- Use the hosted enrichment endpoint for all future report runs.
- If a local CLI is still desired, wrap the HTTPS API with a lightweight script that
  exchanges credentials and forwards payloads to the managed service.
