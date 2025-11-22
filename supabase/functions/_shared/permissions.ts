import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type UserType =
  | "superadmin"
  | "admin"
  | "channel_partner"
  | "vendor"
  | "distributor"
  | "end_user";

type UserProfile = {
  user_type: UserType;
  is_premium: boolean;
};

type Product = {
  id: string;
};

type ProductAccess = {
  premium_only: boolean;
};

export async function buildSupabaseForRequest(req: Request) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

export async function getUserAndType(
  supabase: any
): Promise<{ userId: string; userType: UserType; isPremium: boolean } | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("user_type, is_premium")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) return null;

  return {
    userId: user.id,
    userType: profile.user_type as UserType,
    isPremium: !!profile.is_premium,
  };
}

export async function canUseProduct(
  supabase: any,
  userType: UserType,
  isPremium: boolean,
  productKey: string
): Promise<boolean> {
  if (userType === "superadmin" || userType === "admin") {
    return true;
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id")
    .eq("product_key", productKey)
    .maybeSingle();

  if (productError || !product) return false;

  const { data: access, error: accessError } = await supabase
    .from("product_access_roles")
    .select("premium_only")
    .eq("product_id", product.id)
    .eq("user_type", userType)
    .maybeSingle();

  if (accessError || !access) return false;

  if (access.premium_only && !isPremium) {
    return false;
  }

  return true;
}
