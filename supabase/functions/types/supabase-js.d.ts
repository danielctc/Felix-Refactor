// @ts-nocheck
// Minimal type definitions for Supabase client
export interface SupabaseClient {
  from(table: string): any;
  auth: any;
  storage: any;
  functions: any;
  rpc(fn: string, params?: any): any;
}

export function createClient(
  supabaseUrl: string,
  supabaseKey: string,
  options?: any
): SupabaseClient;
