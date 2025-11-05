// @ts-nocheck
// Comprehensive Supabase client type stub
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

export type { SupabaseClient as default };
