import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppSettings = {
  loginUrl: string;
  heroImageUrl: string;
  heroImageAlt: string;
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  loginUrl: "/auth",
  heroImageUrl: "https://placehold.co/600x400",
  heroImageAlt: "Canvas Lens hero image",
};

type AppSettingsRow = {
  login_url: string | null;
  hero_image_url: string | null;
  hero_image_alt: string | null;
};

const fetchAppSettings = async (): Promise<AppSettings> => {
  try {
    const client = supabase as unknown as SupabaseClient<any>;
    const { data, error } = await client
      .from("app_settings")
      .select("login_url, hero_image_url, hero_image_alt")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle<AppSettingsRow>();

    if (error) {
      console.error("Failed to load app settings", error);
      return DEFAULT_APP_SETTINGS;
    }

    if (!data) {
      return DEFAULT_APP_SETTINGS;
    }

    return {
      loginUrl: data.login_url ?? DEFAULT_APP_SETTINGS.loginUrl,
      heroImageUrl: data.hero_image_url ?? DEFAULT_APP_SETTINGS.heroImageUrl,
      heroImageAlt: data.hero_image_alt ?? DEFAULT_APP_SETTINGS.heroImageAlt,
    };
  } catch (error) {
    console.error("Unexpected error loading app settings", error);
    return DEFAULT_APP_SETTINGS;
  }
};

export const useAppSettings = () =>
  useQuery({
    queryKey: ["appSettings"],
    queryFn: fetchAppSettings,
    staleTime: 1000 * 60 * 5,
  });
