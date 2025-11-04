# Rube MCP Server Access Notes

The Thesys tooling in this environment exposes Rube as a Model Context Protocol (MCP) server rather than a direct CLI binary. Calling `rube --help` or `python -m rube` therefore returns `command not found`, even though the service itself is available through the MCP runtime.

## How to connect

1. Use an MCP-compatible client (for example, the Rube connector inside the Thesys dashboard or any MCP CLI shim).
2. Point the client at the running MCP server declared for this workspace. When using the standard CLI shim, the connection command looks like:

   ```bash
   mcp-client connect rube
   ```

3. Once connected, issue the Control Frame JSON via the MCP session. The server will orchestrate the allowed tools (search, crawl, sentiment, etc.) and stream the structured report payload back to the client.

## Why the CLI calls fail

- The previous investigation only attempted to locate a standalone executable or Python entry point.
- In the MCP model, those binaries are optional—clients talk to a persistent server instead.
- As a result, `command not found` reflects the absence of the optional shim, not the absence of Rube itself.

## Next steps

- Use the MCP connector for all future Thesys report runs.
- If a local CLI is still desired, install the lightweight shim that proxies to the MCP server, or export the MCP socket via environment variables so existing scripts can connect automatically.
