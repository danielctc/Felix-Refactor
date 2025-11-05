// @ts-nocheck
declare module "https://deno.land/std@0.168.0/http/server.ts" {
  export type ServeHandler = (request: Request) => Response | Promise<Response>;
  
  export interface ServeInit {
    port?: number;
    hostname?: string;
    signal?: AbortSignal;
    onListen?: (params: { hostname: string; port: number }) => void;
  }
  
  export function serve(
    handler: ServeHandler,
    options?: ServeInit
  ): void | Promise<void>;
}

declare module "https://deno.land/x/zod@v3.22.4/mod.ts" {
  export const z: any;
  export type infer<T> = any;
}

declare module "https://esm.sh/@supabase/supabase-js@2.39.3" {
  export interface SupabaseClient {
    from(table: string): any;
    auth: any;
    storage: any;
    functions: any;
    rpc(fn: string, params?: any): any;
  }
  
  export interface User {
    id: string;
    email?: string;
    [key: string]: any;
  }
  
  export function createClient(
    supabaseUrl: string,
    supabaseKey: string,
    options?: any
  ): SupabaseClient;
}

export {};
