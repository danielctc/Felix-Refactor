import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";

import { DashboardLayout } from "@/components/DashboardLayout";
import { useAppSettings } from "@/components/useAppSettings";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, Upload, X } from "lucide-react";
import { VideoUpload } from "@/components/VideoUpload";

const appSettingsSchema = z.object({
  loginUrl: z.string().min(1, "Login URL is required"),
  heroImageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  heroImageAlt: z.string(),
  heroVideoUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  videoGuideUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  landingSecondaryImageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  landingSecondaryImageAlt: z.string(),
  dashboardHeroImageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  dashboardHeroImageAlt: z.string(),
  dashboardSecondaryImageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  dashboardSecondaryImageAlt: z.string(),
});

type AppSettingsFormValues = z.infer<typeof appSettingsSchema>;

const AdminSettings = () => {
  const { data: appSettings, isPending: isLoadingSettings } = useAppSettings();
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [heroImagePreview, setHeroImagePreview] = useState<string | null>(null);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<AppSettingsFormValues>({
    resolver: zodResolver(appSettingsSchema),
    values: {
      loginUrl: appSettings?.loginUrl ?? "/auth",
      heroImageUrl: appSettings?.heroImageUrl ?? "",
      heroImageAlt: appSettings?.heroImageAlt ?? "",
      heroVideoUrl: appSettings?.heroVideoUrl ?? "",
      videoGuideUrl: appSettings?.videoGuideUrl ?? "",
      landingSecondaryImageUrl: appSettings?.landingSecondaryImageUrl ?? "",
      landingSecondaryImageAlt: appSettings?.landingSecondaryImageAlt ?? "",
      dashboardHeroImageUrl: appSettings?.dashboardHeroImageUrl ?? "",
      dashboardHeroImageAlt: appSettings?.dashboardHeroImageAlt ?? "",
      dashboardSecondaryImageUrl: appSettings?.dashboardSecondaryImageUrl ?? "",
      dashboardSecondaryImageAlt: appSettings?.dashboardSecondaryImageAlt ?? "",
    },
  });

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setIsUploading(true);
      
      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `hero-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      // Upload file to storage
      const { error: uploadError, data } = await supabase.storage
        .from('app-assets')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('app-assets')
        .getPublicUrl(filePath);

      toast.success('Image uploaded successfully');
      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setHeroImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload and set URL
    const uploadedUrl = await uploadImage(file);
    if (uploadedUrl) {
      form.setValue('heroImageUrl', uploadedUrl);
    }
  };

  // Load existing settings ID
  useEffect(() => {
    const loadSettingsId = async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("id")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (data?.id) {
        setSettingsId(data.id);
        console.log('📋 [AdminSettings] Loaded existing settings ID:', data.id);
      }
    };
    loadSettingsId();
  }, []);

  const onSubmit = async (values: AppSettingsFormValues) => {
    console.log('💾 [AdminSettings] Starting save...', values);
    setIsSaving(true);
    try {
      console.log('📤 [AdminSettings] Upserting to database...');
      
      const payload = {
        ...(settingsId && { id: settingsId }), // Include ID if updating existing
        login_url: values.loginUrl,
        hero_image_url: values.heroImageUrl || null,
        hero_image_alt: values.heroImageAlt || null,
        hero_video_url: values.heroVideoUrl || null,
        video_guide_url: values.videoGuideUrl || null,
        landing_secondary_image_url: values.landingSecondaryImageUrl || null,
        landing_secondary_image_alt: values.landingSecondaryImageAlt || null,
        dashboard_hero_image_url: values.dashboardHeroImageUrl || null,
        dashboard_hero_image_alt: values.dashboardHeroImageAlt || null,
        dashboard_secondary_image_url: values.dashboardSecondaryImageUrl || null,
        dashboard_secondary_image_alt: values.dashboardSecondaryImageAlt || null,
        updated_at: new Date().toISOString(),
      };

      const { error, data } = await supabase
        .from("app_settings")
        .upsert(payload)
        .select()
        .single();

      console.log('📥 [AdminSettings] Upsert response:', { data, error });

      if (error) {
        console.error('❌ [AdminSettings] Upsert error:', error);
        throw error;
      }

      // Store the ID for future updates
      if (data?.id && !settingsId) {
        setSettingsId(data.id);
      }

      console.log('🔄 [AdminSettings] Invalidating query cache...');
      await queryClient.invalidateQueries({ queryKey: ["appSettings"] });
      
      console.log('✅ [AdminSettings] Settings saved successfully');
      toast.success("Settings saved and persisted to database");
    } catch (error) {
      console.error("💥 [AdminSettings] Error saving settings:", error);
      toast.error(`Failed to save settings: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      console.log('🏁 [AdminSettings] Save complete, resetting isSaving');
      setIsSaving(false);
    }
  };

  if (isLoadingSettings) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">App Settings</h1>
          <p className="text-sm text-muted-foreground">
            Configure application-wide settings including hero artwork and video guides
          </p>
        </div>

        <Separator />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Hero Section</CardTitle>
                <CardDescription>
                  Configure the hero area on the homepage. You can use either a video (16:9 recommended) or an image.
                  Video takes priority if both are provided.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="heroVideoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hero Video (YouTube/Vimeo/Upload)</FormLabel>
                      <FormControl>
                        <VideoUpload
                          onVideoChange={field.onChange}
                          currentVideoUrl={field.value}
                        />
                      </FormControl>
                      <FormDescription>
                        Upload a video or provide an embed URL. This takes priority over the image if provided.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator />

                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <FormField
                        control={form.control}
                        name="heroImageUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Hero Image URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://example.com/hero.jpg" {...field} />
                            </FormControl>
                            <FormDescription>
                              Fallback image if no video is provided. Recommended 16:9 aspect ratio.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex flex-col gap-2 pt-8">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploading}
                        onClick={() => document.getElementById('hero-image-upload')?.click()}
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Upload className="mr-2 h-4 w-4" />
                            Upload Image
                          </>
                        )}
                      </Button>
                      <input
                        id="hero-image-upload"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </div>
                  </div>

                  {(heroImagePreview || form.watch('heroImageUrl')) && (
                    <div className="relative">
                      <img
                        src={heroImagePreview || form.watch('heroImageUrl')}
                        alt="Hero preview"
                        className="h-40 w-full rounded-lg border object-cover"
                      />
                      {heroImagePreview && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute right-2 top-2"
                          onClick={() => {
                            setHeroImagePreview(null);
                            form.setValue('heroImageUrl', '');
                          }}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="heroImageAlt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hero Image Alt Text</FormLabel>
                      <FormControl>
                        <Input placeholder="Canvas Lens hero artwork" {...field} />
                      </FormControl>
                      <FormDescription>
                        Descriptive text for accessibility
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tile Imagery</CardTitle>
                <CardDescription>
                  Optional artwork used by the bento tiles on the marketing landing page and dashboard home.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                    Landing page
                  </h3>
                  <FormField
                    control={form.control}
                    name="landingSecondaryImageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary image URL</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com/landing-tile.jpg" {...field} />
                        </FormControl>
                        <FormDescription>
                          Appears in the supporting imagery tile (portrait orientation recommended).
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="landingSecondaryImageAlt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary image alt text</FormLabel>
                        <FormControl>
                          <Input placeholder="Analyst evidence illustration" {...field} />
                        </FormControl>
                        <FormDescription>Accessible description for the landing tile artwork.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Dashboard hero
                    </h3>
                    <FormField
                      control={form.control}
                      name="dashboardHeroImageUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hero image URL</FormLabel>
                          <FormControl>
                            <Input placeholder="https://example.com/dashboard-hero.jpg" {...field} />
                          </FormControl>
                          <FormDescription>Displayed in the dashboard hero artwork tile.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dashboardHeroImageAlt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hero image alt text</FormLabel>
                          <FormControl>
                            <Input placeholder="Dashboard hero imagery" {...field} />
                          </FormControl>
                          <FormDescription>Accessible description for the dashboard hero media tile.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                      Dashboard supporting tile
                    </h3>
                    <FormField
                      control={form.control}
                      name="dashboardSecondaryImageUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Supporting image URL</FormLabel>
                          <FormControl>
                            <Input placeholder="https://example.com/dashboard-tile.jpg" {...field} />
                          </FormControl>
                          <FormDescription>Appears in the evidence runway tile (portrait orientation recommended).</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dashboardSecondaryImageAlt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Supporting image alt text</FormLabel>
                          <FormControl>
                            <Input placeholder="Evidence runway illustration" {...field} />
                          </FormControl>
                          <FormDescription>Accessible description for the dashboard supporting tile.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Video Guide</CardTitle>
                <CardDescription>
                  Configure the video guide shown when users click "Watch video guide"
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="videoGuideUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Video Guide (YouTube/Vimeo/Upload)</FormLabel>
                      <FormControl>
                        <VideoUpload
                          onVideoChange={field.onChange}
                          currentVideoUrl={field.value}
                        />
                      </FormControl>
                      <FormDescription>
                        Upload a video or provide an embed URL for the tutorial video shown in the modal
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Authentication</CardTitle>
                <CardDescription>
                  Configure authentication-related settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="loginUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Login URL</FormLabel>
                      <FormControl>
                        <Input placeholder="/auth" {...field} />
                      </FormControl>
                      <FormDescription>
                        The URL path for the login page
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Settings
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
