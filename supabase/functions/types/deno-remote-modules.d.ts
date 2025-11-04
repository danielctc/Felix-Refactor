// @ts-nocheck
declare module "https://deno.land/std@0.168.0/http/server.ts" {
  export type { ServeHandler, ServeInit } from "./deno-http-server";
  export { serve } from "./deno-http-server";
}

declare module "https://deno.land/x/zod@v3.22.4/mod.ts" {
  export * from "./zod";
}

declare module "https://esm.sh/@supabase/supabase-js@2.39.3" {
  export * from "./supabase-js";
}
