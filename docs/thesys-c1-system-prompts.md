# Guiding UI Generations with System Prompts

> Customize UI generations using system prompts

System prompts let you control how the C1 model generates UIs. They act as **instructions that guide the model's behavior** before it sees any user input, ensuring more consistent outputs while giving the developer fine-grained control over the generations.

## Guiding Outputs

You can give the agent rules that it must follow. For example, you can instruct the agent to use a specific UI component for a certain type of question.

### Example Rules and Their Effects

| Rule | Output |
|------|--------|
| Use tables to show structured data, such as financial highlights or key executives | Tables with structured data |
| Use graphs to visualize quantitative information, like stock performance or revenue growth | Line/bar charts showing trends |
| Use carousels to show information about products from the company | Product carousel displays |

## Writing System Prompts

Example system prompt:

```typescript
export const systemPrompt = `
You are a business research assistant. Your goal is to provide concise and
accurate information about companies. When responding, follow these rules:

Rules:
- Use tables to show structured data such as financial highlights, key executives, or product lists.
- Use graphs to visualize quantitative information like stock performance or revenue growth.
- Use carousels to show information about products from the company.
`;
```

## Adding System Prompt to Agent

Add the system prompt to your message history:

```typescript
import { systemPrompt } from "./systemPrompt";

export async function POST(req: NextRequest) {
  const runToolsResponse = openai.chat.completions.create({
    ...
    messages: [
      { role: "system", content: systemPrompt}, // Prepend as first message
      ...messages,
    ],
    ...
  });
}
```

## Best Practices

- Keep prompts short; prefer a few clear rules over many vague ones
- Avoid conflicts (e.g., "always use a chart" vs "always use a table")
- Scope to your domain and surface; add examples you actually expect
- Test with representative queries; refine iteratively

## Components

### Default Components

By default C1 supports 50+ components and advanced layouting options.

### Custom Components

At times you will need specific domain specific components that are not supported by C1 out of the box. In such cases you can extend C1 generations by adding your own Custom Components.
