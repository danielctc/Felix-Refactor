import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";

import { DashboardLayout } from "@/components/DashboardLayout";
import { useAppSettings } from "@/components/useAppSettings";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const appSettingsSchema = z.object({
  loginUrl: z.string().min(1, "Login URL is required"),
  heroImageUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  heroImageAlt: z.string(),
  heroVideoUrl: z.string().url("Must be a valid URL").or(z.literal("")),
  videoGuideUrl: z.string().url("Must be a valid URL").or(z.literal("")),
});

type AppSettingsFormValues = z.infer<typeof appSettingsSchema>;

const AdminSettings = () => {
  useRequireAdmin();
  const { data: appSettings, isPending: isLoadingSettings } = useAppSettings();
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<AppSettingsFormValues>({
    resolver: zodResolver(appSettingsSchema),
    values: {
      loginUrl: appSettings?.loginUrl ?? "/auth",
      heroImageUrl: appSettings?.heroImageUrl ?? "",
      heroImageAlt: appSettings?.heroImageAlt ?? "",
      heroVideoUrl: appSettings?.heroVideoUrl ?? "",
      videoGuideUrl: appSettings?.videoGuideUrl ?? "",
    },
  });

  const onSubmit = async (values: AppSettingsFormValues) => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("app_settings")
        .upsert({
          login_url: values.loginUrl,
          hero_image_url: values.heroImageUrl || null,
          hero_image_alt: values.heroImageAlt || null,
          hero_video_url: values.heroVideoUrl || null,
          video_guide_url: values.videoGuideUrl || null,
          updated_at: new Date().toISOString(),
        });

      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: ["appSettings"] });
      toast.success("Settings saved successfully");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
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
                      <FormLabel>Hero Video URL (YouTube/Vimeo embed)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://www.youtube.com/embed/..." {...field} />
                      </FormControl>
                      <FormDescription>
                        Embed URL for a 16:9 video. This takes priority over the image if provided.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator />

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
                      <FormLabel>Video Guide URL (YouTube/Vimeo embed)</FormLabel>
                      <FormControl>
                        <Input placeholder="https://www.youtube.com/embed/..." {...field} />
                      </FormControl>
                      <FormDescription>
                        Embed URL for the tutorial video that appears in the modal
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
