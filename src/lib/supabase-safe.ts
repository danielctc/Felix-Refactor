import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

let supabaseClient: SupabaseClient<Database> | null = null;
let initError: Error | null = null;
let initAttempted = false;

const url = (import.meta as any).env.VITE_SUPABASE_URL;
const key = (import.meta as any).env.VITE_SUPABASE_PUBLISHABLE_KEY;
const hasEnvVars = !!(url && key);

async function initializeClient(): Promise<void> {
  if (initAttempted) return;
  initAttempted = true;

  if (!hasEnvVars) {
    console.warn('⚠ Supabase environment variables not found - running in offline mode');
    return;
  }

  try {
    const module = await import('@/integrations/supabase/client');
    supabaseClient = module.supabase;
    console.log('✓ Supabase client initialized successfully');
  } catch (error) {
    initError = error as Error;
    console.error('✗ Failed to initialize Supabase client:', error);
  }
}

// Start initialization immediately
initializeClient();

export function getSupabaseClient(): SupabaseClient<Database> | null {
  return supabaseClient;
}

export function isSupabaseAvailable(): boolean {
  return supabaseClient !== null;
}

export function getSupabaseError(): Error | null {
  return initError;
}

export function hasSupabaseEnvVars(): boolean {
  return hasEnvVars;
}
