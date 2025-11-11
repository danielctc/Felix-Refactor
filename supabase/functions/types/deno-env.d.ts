// Type definitions for Deno environment
// This stub file satisfies TypeScript compiler references
// Actual Deno types are provided by the Deno runtime

declare global {
  namespace Deno {
    export const env: {
      get(key: string): string | undefined;
    };
  }
}

export {};
