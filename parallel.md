# Parallel Web Systems – Reference for LLM Agents

This file gives a compact but detailed view of the Parallel Web Systems APIs, aimed at LLM agents and tools.

It covers:

- Authentication and headers  
- Web Tools  
  - Search API  
  - Extract API  
- Web Agents  
  - Task API (including Deep Research, Task Groups, research basis, webhooks, streaming)  
  - FindAll API  
  - Monitor API  
  - Chat API  
- MCP servers and OAuth  
- Common patterns and safety notes  

Where names or beta headers change over time, treat them as examples rather than fixed values.

---

## 1. Core concepts

### 1.1 Base URL and auth

- Base URL: `https://api.parallel.ai`  
- APIs use one of two styles:

  1. `x-api-key: <PARALLEL_API_KEY>` header  
  2. `Authorization: Bearer <PARALLEL_API_KEY>` header (Chat and MCP‑style use)

Your client must keep the key server‑side and never expose it to the browser.

### 1.2 Versioning and beta headers

Some endpoints are marked as beta and require a `parallel-beta` header, for example:

- Search / Extract beta:
  - `parallel-beta: search-extract-2025-10-10` :contentReference[oaicite:0]{index=0}  
- FindAll beta:
  - `parallel-beta: findall-2025-09-15` :contentReference[oaicite:1]{index=1}  
- Task MCP beta:
  - `parallel-beta: mcp-server-2025-07-17` for MCP tool calling in Tasks :contentReference[oaicite:2]{index=2}  

These values may be updated by Parallel over time. LLM tools should read them from configuration or constants, not hard‑code.

### 1.3 Processors and cost tiers

Many APIs use a `processor` field to express cost / quality:

- Examples:
  - "lite"
  - "base"
  - "core"
  - "pro"
  - "ultra" :contentReference[oaicite:3]{index=3}  

Deep Research is only available for `pro` and `ultra` processors.

---

## 2. Web Tools

Web Tools give you direct access to web pages and the Parallel index. They are mainly:

- Search API (`/v1beta/search`)  
- Extract API (`/v1beta/extract`)  

These are often an input to your own LLM, rather than returning final prose answers.

### 2.1 Search API

**Purpose**

Turn a natural language research objective into LLM‑ready excerpts, drawn from Parallel’s web index. Replaces many ad‑hoc keyword searches with a single call. :contentReference[oaicite:4]{index=4}  

**Endpoint**

- `POST /v1beta/search` (beta) :contentReference[oaicite:5]{index=5}  

**Headers**

- `Content-Type: application/json`  
- `x-api-key: <PARALLEL_API_KEY>`  
- `parallel-beta: search-extract-2025-10-10`  

**Key request fields**

```json
{
  "objective": "Find recent benchmarks for Parallel's Search API.",
  "search_queries": [
    "Parallel Search API benchmark",
    "Parallel web index performance"
  ],
  "max_results": 10,
  "excerpts": {
    "max_chars_per_result": 10000
  }
}
```
