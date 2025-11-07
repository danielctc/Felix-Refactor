# Integrate Data via Tool Calling

> Connect your data to the API endpoint to present data-based answers

Generative UI is most useful when the model can call into your data and services. C1 supports **tool integration**, so that your UIs are powered by live data rather than raw LLM responses.

## What are Tools?

A tool is an API or function you expose to the model. Instead of guessing/hallucinating values, the model can call your tool and use the results to generate UI.

Examples of tools:
- Fetching live stock prices from a finance API
- Querying a database for users or orders
- Calling an internal microservice
- Running a calculation or simulation

## How Tools Fit Into the Flow

```
User request → Thesys C1 → Tool call: API/DB/function → Back to C1 → C1 DSL → C1 React SDK → Rendered UI
```

Tool calling / Function calling behaves in the same way as any standardized LLM endpoint.

## Example: Web Search Tool

### 1. Define the Tool

```typescript
import { tavily } from "@tavily/core";

const tavilyClient = tavily({ apiKey: process.env.TAVILY_API_KEY });

export const tools = [
  {
    type: "function",
    function: {
      name: "web_search",
      description: "Search the web for a given query, will return details about anything including business",
      parse: (input) => JSON.parse(input) as { searchQuery: string },
      parameters: zodToJsonSchema(
        z.object({
          searchQuery: z.string().describe("search query"),
        })
      ) as JSONSchema,
      function: async ({ searchQuery }: { searchQuery: string }) => {
        const results = await tavilyClient.search(searchQuery, {
          maxResults: 5,
        });
        return JSON.stringify(results);
      },
      strict: true,
    },
  },
];
```

### 2. Instruct the Agent

Create a system prompt:

```typescript
export const systemPrompt = `
You are a business research assistant just like crunchbase. You answer questions about a company or domain.
Given a company name or domain, you will search the web for the latest information.
`;
```

### 3. Pass Tools to Agent

```typescript
import { systemPrompt } from "./systemPrompt";
import { tools } from "./tools";

export async function POST(req: NextRequest) {
  const llmStream = await client.beta.chat.completions.runTools({
    model: "c1/anthropic/claude-sonnet-4/v-20250617",
    messages: [
      { role: "system", content: systemPrompt },
      ...messages
    ],
    tools,
    stream: true,
  });
}
```

### 4. Test It Out

Try asking "Who is the current president of United States?" - the model will use the web search tool to fetch current information.
