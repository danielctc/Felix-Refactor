import type { 
  SupabaseClient as SupabaseClientType, 
  User as UserType,
  AuthTokenResponse as AuthTokenResponseType,
  AuthResponse as AuthResponseType
} from "@supabase/supabase-js";
import { createClient as createClientFn } from "@supabase/supabase-js";

export type SupabaseClient = SupabaseClientType;
export type User = UserType;
export type AuthTokenResponse = AuthTokenResponseType;
export type AuthResponse = AuthResponseType;
export const createClient = createClientFn;
