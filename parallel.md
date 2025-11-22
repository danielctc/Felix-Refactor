# Parallel Web Systems – LLM usage guide

This document gives a compact view of the Parallel APIs so an LLM (or tool layer) can choose the right API, form requests, and interpret responses.

Parallel offers:

- **Web Tools**  
  - **Search API** – semantic web search with excerpts for LLMs.  
  - **Extract API** – convert URLs and PDFs to clean markdown, with excerpts or full content.  

- **Web Agents**  
  - **Task API** – structured web research and enrichment tasks.  
  - **FindAll API** – turn a natural language brief into a custom dataset.  
  - **Monitor API** – continuous monitoring for changes on the web with webhooks.  

- **Chat API**  
  - OpenAI‑compatible chat endpoint with built‑in web research.  

Cross‑cutting features:

- Multiple **processors** (Base, Pro, Ultra etc.) with different speed/quality trade‑offs.  
- **Source Policy**, rate limits, warnings, webhooks and status pages as shared infrastructure.  
- SDKs (Python, TypeScript) and MCP servers so assistants can call these APIs as tools.  

---

## 1. Authentication and endpoints

All APIs use the same base:

- Base URL: `https://api.parallel.ai`  
- Auth header: `x-api-key: $PARALLEL_API_KEY`  

Some beta endpoints require a feature header, for example:

```http
parallel-beta: search-extract-2025-10-10
```

This header is used by Search and Extract at the time of writing.

The general pattern in curl:

```bash
curl https://api.parallel.ai/<path> \
  -H "Content-Type: application/json" \
  -H "x-api-key: $PARALLEL_API_KEY" \
  -d '{ ... }'
```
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

* Turn a natural language objective and optional search queries into a ranked list of URLs with rich excerpts tuned for LLM consumption.

**Endpoint**

* `POST /v1beta/search`

**Key request fields**

* `objective` (string) – what the agent wants to know in natural language.
* `search_queries` (array of string) – optional concrete web queries.
* `max_results` (int) – number of results to return.
* `excerpts` – object that controls excerpt length:

  * `max_chars_per_result` (int) – character budget per result.

Typical request:

```json
{
  "objective": "When was the United Nations established?",
  "search_queries": [
    "Founding year UN",
    "Year of founding United Nations"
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

**Response shape (simplified)**

* A list of results with fields like:

  * `url`
  * `title`
  * `excerpts` – text spans relevant to the objective
  * possibly source metadata and scoring

**LLM usage tips**

* Use `objective` to describe the full task in one sentence.
* Use `search_queries` if you need hard keywords or site bias.
* For detailed work, call Search first, then pass chosen URLs into Extract or Task.

---

### 2.2 Extract API

**Purpose**

* Convert any public URL (web page or PDF) into markdown that is easy for an LLM to read.
* Support two main modes: focused excerpts based on an objective, or full content.

**Endpoint**

* `POST /v1beta/extract`

**Key request fields**

* `urls` (array of string) – pages to extract.
* `objective` (string) – optional; shapes which parts of the page are extracted as excerpts.
* `excerpts` (bool) – whether to return focused excerpts.
* `full_content` (bool) – whether to return full page content.

Example:

```json
{
  "urls": ["https://www.un.org/en/about-us/history-of-the-un"],
  "objective": "When was the United Nations established?",
  "excerpts": true,
  "full_content": false
}
```

**Response shape (simplified)**

* For each URL, extraction result(s) with:

  * markdown text
  * metadata such as URL and possibly title

**LLM usage tips**

* Use `excerpts=true` and `full_content=false` for tight context windows.
* Use `full_content=true` when you want a complete document for later chunking.
* Combine Search + Extract: Search selects pages, Extract pulls content.

---

## 3. Web Agents

### 3.1 Task API

**Purpose**

* Run structured web research tasks.
* Accept a natural language input and a structured `task_spec` describing the desired output.

**Core ideas**

* A **Task** is “web research with defined inputs and outputs”.
* You can:

  * Ask a free‑form question and get text.
  * Ask for structured JSON using a JSON schema or natural language description.
  * Run many tasks at once.

**Main endpoints**

* `POST /v1/tasks/runs` – create a run.
* `GET /v1/tasks/runs/{run_id}` – fetch run status.
* `GET /v1/tasks/runs/{run_id}/result` – fetch final result, including Basis details (citations, reasoning, confidence, excerpts).

**Request shape (simplified)**

```json
{
  "task_spec": {
    "output_schema": {
      "type": "json",
      "json_schema": { "... standard JSON schema ..." }
    }
  },
  "input": "United Nations",
  "processor": "base"
}
```

You can also pass `output_schema` as a natural language description for simpler use cases.

**Run lifecycle**

1. Create run with `POST /v1/tasks/runs`.
2. Receive a `run_id` and initial status (for example `queued`).
3. Poll `GET /v1/tasks/runs/{run_id}/result` until complete.

**Processors**

* `processor` controls depth and cost: e.g. `base`, `pro`, `ultra`, plus advanced tiers (Ultra2x etc.).

**Deep Research mode**

Deep Research is a specialised use of the Task API for complex questions.

Typical traits:

* Only available on higher processors (`pro`, `ultra` and similar).
* The Task plans queries, follows links, and composes a full report.
* The result often includes:

  * Long‑form markdown report.
  * Short summary.
  * Optional structured fields such as charts.
  * Basis data with citations and confidence per field.

An LLM that needs a “research report” rather than a quick answer should use this mode.

**LLM usage tips**

* Use Task when you need:

  * Structured outputs.
  * Multi‑step research and citations.
  * Enrichment of existing entities.

* Use Deep Research for bigger questions that are not well served by a single Search + Extract pass.

---

### 3.2 FindAll API

**Purpose**

* Turn a natural language description of entities into a **dataset**.
* Find entities on the web, evaluate them against match conditions, and enrich matches with structured fields.

**Stages**

1. **Generate candidates** from the web based on the schema.
2. **Evaluate candidates** against match conditions → `matched` or `unmatched`.
3. **Enrich matches** via Task API only for `matched` items.

**Workflow**

1. **Ingest** – convert natural language query into a structured schema.
2. **Run** – start FindAll run.
3. **Poll** – track status and partial results.
4. **Fetch** – retrieve final matched set with reasoning and citations.

The docs mention: query → schema → `findall_id` → results.

**Endpoints (core)**

* `POST /v1beta/findall/runs` – start a run.
* `GET /v1beta/findall/runs/{findall_id}` – check status.
* `GET /v1beta/findall/runs/{findall_id}/events` – event stream.
* There is also an “extend run” endpoint for adding more matches.

**LLM usage tips**

* Use FindAll when the user wants a **list of entities** that fit criteria, not just answers.

* Good for:

  * Prospect lists.
  * Portfolio company search.
  * Thematic screens (for example “B2B SaaS climate tools in Europe with Series A funding”).

* LLM should:

  * First design the schema and enrichment fields.
  * Then start a run and poll until done.
  * Then summarise or pass the dataset onward.

---

### 3.3 Monitor API

**Purpose**

* Continuously watch the web for changes relevant to a query, and send updates on a schedule.

**Key ideas**

* “Always on” search: define a query once and receive events when new material appears.
* Supports schedules such as hourly, daily, weekly.
* Sends concise updates with links via webhooks.

**Use cases**

* News tracking for a company or topic.
* Competitor monitoring (new features, pricing, campaigns).
* Regulatory or policy changes.
* Watchlists for deals or research targets.

**Features**

* Scheduling.
* Webhooks for updates and completion events.
* Event history and lookback windows.
* Lifecycle control: update cadence, webhook URL, metadata, delete monitor.

**LLM usage tips**

* Use Monitor where the user wants a **feed** over time, not a single answer.
* LLM should:

  * Create a monitor for each long‑running interest.
  * Store monitor ids.
  * Interpret webhook payloads or fetched events and then call downstream tools (for example Task for enrichment).

---

## 4. Chat API

**Purpose**

* Provide chat completions compatible with OpenAI Chat Completions, with built‑in web research.
* Focus on low latency interactive use.

**Endpoint**

* `POST /chat/completions` (OpenAI‑style).

**Key details**

* Model name: `speed`.

* Drop‑in use with OpenAI SDKs by:

  * Changing the base URL to the Parallel endpoint.
  * Swapping API key.
  * Setting model to "speed".

* Designed for:

  * Chat interfaces.
  * Interactive tools with streaming.

Example configuration steps in the docs: use official OpenAI SDKs, set base URL, key, and model.

**LLM usage tips**

* Use Chat for conversational front ends that need quick responses.
* Use Task for heavy research and structured outputs.

---

## 5. Cross‑cutting features

### 5.1 Source Policy, warnings, rate limits and webhooks

The docs share common pages for these across APIs.

* **Source Policy** – control which sources Parallel may use and how they are prioritised.

* **Warnings and Errors** – structured warnings and error codes in responses.

* **Rate Limits** – per‑API limits, for example:

  * Search/Extract beta: typical request budgets in the hundreds per minute.
  * Chat: p50 time‑to‑first‑token around a few seconds, with 300 RPM default.

* **Webhook Setup** – instructions for adding webhooks to Task, FindAll, Monitor runs.

* **Status page** – uptime and incident reports.

### 5.2 SDKs and MCP

* **Python SDK** – `parallel` package, wraps the REST API.
* **TypeScript SDK** – `parallel-web` package.
* **MCP servers** – Search and Task MCP allow tools like Claude Desktop, VS Code, Cursor, ChatGPT and others to use Parallel as tools.

MCP servers are helpful where the runtime already supports MCP and you want to avoid writing direct HTTP code.

### 5.3 OAuth and marketplace

* **OAuth provider** – Parallel exposes an OAuth flow so that applications can obtain API keys or tokens on behalf of users.
* **AWS Marketplace** – Parallel plans are available via AWS Marketplace for billing through AWS.

An LLM tool can either use a direct API key or rely on tokens issued via OAuth.

---

## 6. How an LLM should choose between APIs

### 6.1 Simple question with sources

Goal:

* Answer a natural language question and quote sources.

Pattern:

1. Call **Search API** with:

   * `objective` describing the question.
   * Possibly one or two `search_queries` to guide the engine.

2. Read excerpts and URLs.

3. Answer based on those excerpts.

4. Return both answer and a list of URLs.

### 6.2 Single page or document analysis

Goal:

* User supplies a URL or a PDF link and wants a summary or extraction.

Pattern:

1. Call **Extract API** with that URL, set:

   * `excerpts=true` and an `objective` for focused extraction, or
   * `full_content=true` for a full document.

2. Use the markdown to summarise or extract specific fields.

### 6.3 Deep research report

Goal:

* Long, multi‑step research with structured sections and charts.

Pattern:

1. Use **Task API**:

   * Choose a high processor (`ultra` or similar) if depth is important.
   * Define `output_schema` to include:

     * A markdown section for the report.
     * A short summary string.
     * A list of chart objects with labels and numeric values.

2. Wait for run completion (or poll).

3. Present the report and charts to the user.

### 6.4 Enrich an existing entity

Goal:

* Given a company or person, fill in fields such as founding date, headcount, funding round.

Pattern:

1. Use **Task API**:

   * Input string should contain entity name and any context (for example domain).
   * `output_schema` describes fields.

2. Use one task per entity or a batch, depending on cost.

### 6.5 Build a dataset from scratch

Goal:

* “Find all X that match these traits and give me a table.”

Pattern:

1. Use **FindAll API**:

   * LLM designs a schema: entity type and enrichment fields.
   * LLM defines match conditions.

2. Start a run, poll until done.

3. Receive a final list of matched entities with structured fields.

4. Optionally re‑enrich rows with Task for deeper fields.

### 6.6 Continuous monitoring

Goal:

* “Tell me whenever something important happens about X.”

Pattern:

1. Use **Monitor API** to create a monitor:

   * `query` summarising the interest.
   * Schedule (hourly, daily, weekly).
   * Webhook URL for this application.

2. When a webhook arrives or events are fetched:

   * Use Task or Search+Extract to expand the event.
   * Turn into a summary or notification.

### 6.7 Latency‑sensitive chat

Goal:

* Chat interface where the assistant should sometimes look at the web, but must respond fast.

Pattern:

* Use **Chat API** with model `speed` and `stream=true`.
* Decide within the prompt or tool logic when to rely on Chat alone and when to pair it with Task/Search for heavier work.

---

## 7. LLM prompting notes

When using Parallel tools, an LLM should:

* State the **objective** clearly in Search and Extract calls.
* For Task and FindAll, design **schemas** that reflect what the user actually cares about, not every possible field.
* Keep `max_results` and excerpt sizes in line with the context window.
* Respect rate limits and fall back gracefully if an endpoint is saturated.
* Treat citations and Basis output (for Task and FindAll) as the main evidence, and prefer them over hallucinated guesses.

---

## 8. What is missing from this document

This file is a guide, not a full reference. An LLM should consult the official docs when it needs details in these areas:

* **Extract API details**

  * Advanced options for selectors, content limits and edge cases such as very large PDFs.

* **Task API (for Deep Research)**

  * Full list of Task parameters, advanced Basis usage, field‑level confidence handling and more complex Deep Research configurations.

* **FindAll API**

  * Complete schema for request and response, including enrichments, exclusion lists, extend‑run behaviour and limits.

* **Monitor API**

  * Exact event payload structure, limits on schedules, lookback windows and webhook retry behaviour.

* **Chat API**

  * Full model list, token limits, streaming semantics and any special parameters beyond standard Chat Completions.

* **MCP servers and OAuth**

  * Precise MCP tool names, configuration examples for different hosts, and the complete OAuth flow for obtaining Parallel tokens.

* **Common patterns and safety notes**

  * Detailed rate‑limit tables, error codes, and best practice for combining Source Policy, Basis and external safety layers in production systems.

This file is safe for other LLMs to read as a reference on how to call Parallel APIs and interpret their results, but it does not replace the authoritative documentation on `https://docs.parallel.ai`.

```
::contentReference[oaicite:55]{index=55}
```
