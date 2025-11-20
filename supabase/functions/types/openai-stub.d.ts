// Stub type definitions for OpenAI to satisfy Deno type resolution
// This is needed because @supabase/functions-js references OpenAI types

declare module "openai" {
  export default class OpenAI {
    constructor(config?: any);
  }
  
  export class OpenAIError extends Error {}
}

declare module "npm:openai@^4.52.5" {
  export * from "openai";
}
