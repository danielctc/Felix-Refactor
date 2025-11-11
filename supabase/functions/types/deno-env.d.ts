// Deno environment types - referenced in tsconfig types array
// This file provides ambient type declarations for the Deno global

declare global {
  namespace Deno {
    export const env: {
      get(key: string): string | undefined;
      toObject(): Record<string, string>;
    };
    
    export function serve(
      handler: (request: Request) => Response | Promise<Response>,
      options?: {
        port?: number;
        hostname?: string;
        signal?: AbortSignal;
        onListen?: (params: { hostname: string; port: number }) => void;
      }
    ): void;
  }
}

export {};
