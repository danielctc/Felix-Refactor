// Stub module for tsconfig.node.json
// Type stubs for remote Deno modules

declare module "https://deno.land/std@0.168.0/http/server.ts" {
  export function serve(handler: (request: Request) => Response | Promise<Response>): void;
}

declare module "https://esm.sh/@supabase/supabase-js@2" {
  export function createClient(url: string, key: string, options?: any): any;
}

declare module "https://deno.land/x/zod@v3.22.4/mod.ts" {
  export const z: any;
  export class ZodError extends Error {
    errors: any[];
  }
}

export {};
