// Global type stubs to prevent type resolution errors
// This allows edge functions to compile even when optional dependencies are referenced

declare module "openai" {
  export default class OpenAI {
    constructor(config?: any);
  }
  export class OpenAIError extends Error {}
}

declare module "npm:openai@^4.52.5" {
  export * from "openai";
}
