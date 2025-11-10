import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseClient } from "@/lib/supabase-safe";

export type AppSettings = {
  loginUrl: string;
  heroImageUrl: string;
  heroImageAlt: string;
  videoGuideUrl: string | null;
  heroVideoUrl: string | null;
  landingSecondaryImageUrl: string | null;
  landingSecondaryImageAlt: string;
  dashboardHeroImageUrl: string | null;
  dashboardHeroImageAlt: string;
  dashboardSecondaryImageUrl: string | null;
  dashboardSecondaryImageAlt: string;
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  loginUrl: "/auth",
  heroImageUrl: "https://placehold.co/600x400",
  heroImageAlt: "Canvas Lens hero image",
  videoGuideUrl: null,
  heroVideoUrl: null,
  landingSecondaryImageUrl: null,
  landingSecondaryImageAlt: "Canvas Lens secondary marketing image",
  dashboardHeroImageUrl: null,
  dashboardHeroImageAlt: "Canvas Lens dashboard hero image",
  dashboardSecondaryImageUrl: null,
  dashboardSecondaryImageAlt: "Canvas Lens dashboard supporting image",
};

type AppSettingsRow = {
  login_url: string | null;
  hero_image_url: string | null;
  hero_image_alt: string | null;
  video_guide_url: string | null;
  hero_video_url: string | null;
  landing_secondary_image_url: string | null;
  landing_secondary_image_alt: string | null;
  dashboard_hero_image_url: string | null;
  dashboard_hero_image_alt: string | null;
  dashboard_secondary_image_url: string | null;
  dashboard_secondary_image_alt: string | null;
};

const fetchAppSettings = async (): Promise<AppSettings> => {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      console.log("App settings: Supabase unavailable, using defaults");
      return DEFAULT_APP_SETTINGS;
    }

    const client = supabase as unknown as SupabaseClient<any>;
    const { data, error } = await client
      .from("app_settings")
      .select(
        "login_url, hero_image_url, hero_image_alt, video_guide_url, hero_video_url, " +
          "landing_secondary_image_url, landing_secondary_image_alt, " +
          "dashboard_hero_image_url, dashboard_hero_image_alt, " +
          "dashboard_secondary_image_url, dashboard_secondary_image_alt"
      )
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
      videoGuideUrl: data.video_guide_url ?? DEFAULT_APP_SETTINGS.videoGuideUrl,
      heroVideoUrl: data.hero_video_url ?? DEFAULT_APP_SETTINGS.heroVideoUrl,
      landingSecondaryImageUrl:
        data.landing_secondary_image_url ?? DEFAULT_APP_SETTINGS.landingSecondaryImageUrl,
      landingSecondaryImageAlt:
        data.landing_secondary_image_alt ?? DEFAULT_APP_SETTINGS.landingSecondaryImageAlt,
      dashboardHeroImageUrl:
        data.dashboard_hero_image_url ?? DEFAULT_APP_SETTINGS.dashboardHeroImageUrl,
      dashboardHeroImageAlt:
        data.dashboard_hero_image_alt ?? DEFAULT_APP_SETTINGS.dashboardHeroImageAlt,
      dashboardSecondaryImageUrl:
        data.dashboard_secondary_image_url ?? DEFAULT_APP_SETTINGS.dashboardSecondaryImageUrl,
      dashboardSecondaryImageAlt:
        data.dashboard_secondary_image_alt ?? DEFAULT_APP_SETTINGS.dashboardSecondaryImageAlt,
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
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });
