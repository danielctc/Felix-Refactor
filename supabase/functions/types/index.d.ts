// Global Deno runtime declarations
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

declare module "https://deno.land/x/zod@v3.22.4/mod.ts" {
  export * from "zod";
}

declare module "npm:resend@2.0.0" {
  export class Resend {
    constructor(apiKey: string);
    emails: {
      send(options: {
        from: string;
        to: string | string[];
        subject: string;
        html: string;
        replyTo?: string;
      }): Promise<{ id: string; error?: any }>;
    };
  }
}

export {};
