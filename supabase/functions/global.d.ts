declare module "https://deno.land/std@0.168.0/http/server.ts" {
  export type ServeHandler = (request: Request) => Response | Promise<Response>;
  export interface ServeInit {
    port?: number;
    hostname?: string;
    signal?: AbortSignal;
    onListen?: (params: { hostname: string; port: number }) => void;
  }
  export function serve(handler: ServeHandler, options?: ServeInit): void | Promise<void>;
}

declare module "https://esm.sh/@supabase/supabase-js@2.39.3" {
  export type { SupabaseClient, User, AuthTokenResponse, AuthResponse } from "@supabase/supabase-js";
  export const createClient: typeof import("@supabase/supabase-js").createClient;
}

declare module "https://deno.land/x/zod@v3.22.4/mod.ts" {
  export * from "zod";
  export const z: typeof import("zod");
}
