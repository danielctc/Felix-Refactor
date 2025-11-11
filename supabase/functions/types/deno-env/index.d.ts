// Deno environment types
declare global {
  namespace Deno {
    export const env: {
      get(key: string): string | undefined;
      toObject(): Record<string, string>;
    };
  }
}

// Export something to make this a valid module
export const __deno_env_types = true;
