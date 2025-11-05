// @ts-nocheck
// Runtime implementation - re-exports actual Supabase client
export { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

// Type definitions for development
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
