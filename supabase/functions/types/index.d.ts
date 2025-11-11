// Global Deno runtime declarations
declare global {
  const console: {
    log(...args: any[]): void;
    error(...args: any[]): void;
    warn(...args: any[]): void;
    info(...args: any[]): void;
    debug(...args: any[]): void;
  };

  const crypto: {
    randomUUID(): string;
    subtle: {
      digest(algorithm: string, data: BufferSource): Promise<ArrayBuffer>;
    };
  };

  function setTimeout(callback: () => void, ms: number): number;
  function clearTimeout(id: number): void;

  type ResponseInit = {
    status?: number;
    statusText?: string;
    headers?: HeadersInit;
  };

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

// Remote module declarations
declare module "https://deno.land/std@0.168.0/http/server.ts" {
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

declare module "https://esm.sh/@supabase/supabase-js@2" {
  export * from "@supabase/supabase-js";
  export { default } from "@supabase/supabase-js";
}

declare module "https://esm.sh/@supabase/supabase-js@2.39.3" {
  export * from "@supabase/supabase-js";
  export { default } from "@supabase/supabase-js";
}

export {};
