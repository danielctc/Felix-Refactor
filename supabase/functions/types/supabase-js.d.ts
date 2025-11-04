export type {
  SupabaseClient,
  User,
  AuthTokenResponse,
  AuthResponse
} from "@supabase/supabase-js";

export const createClient: typeof import("@supabase/supabase-js").createClient;
