import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Upload, Loader2, Eye, TrendingUp, MousePointerClick } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  useFeaturedContent,
  useUpdateFeaturedContent,
  useUploadFeaturedImage,
  useCreateFeaturedContent,
} from "./hooks";

export const FeaturedContentManager = () => {
  const { data: featuredContent, isPending } = useFeaturedContent();
  const updateContent = useUpdateFeaturedContent();
  const uploadImage = useUploadFeaturedImage();
  const createContent = useCreateFeaturedContent();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [mediaType, setMediaType] = useState<"image" | "video">("image");

  // Sync form state with fetched data
  useEffect(() => {
    if (featuredContent) {
      setTitle(featuredContent.title);
      setDescription(featuredContent.description);
      setIsActive(featuredContent.is_active);
      setLinkUrl(featuredContent.link_url || "");
      setMediaType(featuredContent.media_type as "image" | "video" || "image");
    }
  }, [featuredContent]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("📁 File selection changed");
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      console.log("✅ File selected:", {
        name: file.name,
        size: file.size,
        type: file.type
      });
      setSelectedFile(file);
      
      // Determine media type from file
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      console.log("📺 Media type detected:", type);
      setMediaType(type);
      
      // Create preview URL
      const url = URL.createObjectURL(file);
      console.log("🖼️ Preview URL created:", url);
      setPreviewUrl(url);
    } else {
      console.log("❌ No file selected");
    }
  };

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const testUpload = async () => {
    console.log("🧪 Testing storage upload permissions...");
    
    try {
      // Check authentication
      const { data: { session } } = await supabase.auth.getSession();
      console.log("Auth check:", { 
        authenticated: !!session,
        userId: session?.user?.id 
      });

      if (!session) {
        toast({
          title: "Not authenticated",
          description: "You must be logged in to test uploads",
          variant: "destructive",
        });
        return;
      }

      // Try to list files in bucket
      const { data: listData, error: listError } = await supabase.storage
        .from("featured-content")
        .list();

      console.log("Bucket list test:", { data: listData, error: listError });

      if (listError) {
        toast({
          title: "Bucket access failed",
          description: listError.message,
          variant: "destructive",
        });
        return;
      }

      // Try to upload a tiny test file
      const testBlob = new Blob(['test'], { type: 'text/plain' });
      const testFile = new File([testBlob], 'test.txt', { type: 'text/plain' });
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("featured-content")
        .upload(`test-${Date.now()}.txt`, testFile);

      console.log("Upload test:", { data: uploadData, error: uploadError });

      if (uploadError) {
        toast({
          title: "Upload permission denied",
          description: uploadError.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Test successful!",
          description: "Upload permissions are working correctly",
        });
      }
    } catch (error) {
      console.error("Test failed:", error);
      toast({
        title: "Test failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleUploadImage = async () => {
    console.log("=== handleUploadImage called ===");
    console.log("selectedFile:", selectedFile);
    console.log("featuredContent:", featuredContent);
    
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select an image or video to upload",
        variant: "destructive",
      });
      return;
    }

    if (!featuredContent) {
      toast({
        title: "Creating content record",
        description: "Setting up featured content...",
      });
      
      try {
        const newContent = await createContent.mutateAsync({
          title: title || "Featured Content",
          description: description || "Discover insights and analytics",
          is_active: isActive,
          media_type: mediaType,
        });
        
        console.log("✅ Content record created:", newContent);
        
        // Now upload with the new content ID
        await uploadImage.mutateAsync({
          file: selectedFile,
          contentId: newContent.id,
          mediaType,
        });

        setSelectedFile(null);
        setPreviewUrl(null);
        const fileInput = document.getElementById('media') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        
        toast({
          title: "Success!",
          description: "Featured content created and media uploaded",
        });
      } catch (error) {
        console.error("❌ Failed to create/upload:", error);
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to create featured content",
          variant: "destructive",
        });
      }
      return;
    }

    console.log("🎬 Uploading to existing content:", featuredContent.id);

    try {
      await uploadImage.mutateAsync({
        file: selectedFile,
        contentId: featuredContent.id,
        mediaType,
      });

      setSelectedFile(null);
      setPreviewUrl(null);
      const fileInput = document.getElementById('media') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
      
      toast({
        title: "Upload successful",
        description: `${mediaType === 'video' ? 'Video' : 'Image'} uploaded successfully`,
      });
    } catch (error) {
      console.error("❌ Upload error:", error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload media",
        variant: "destructive",
      });
    }
  };

  const handleSave = async () => {
    if (!featuredContent) return;

    try {
      await updateContent.mutateAsync({
        id: featuredContent.id,
        title,
        description,
        is_active: isActive,
        link_url: linkUrl || null,
      });

      toast({
        title: "Saved successfully",
        description: "Featured content settings have been updated",
      });
    } catch (error) {
      console.error("Save error:", error);
      toast({
        title: "Save failed",
        description: error instanceof Error ? error.message : "Failed to save changes",
        variant: "destructive",
      });
    }
  };

  if (isPending) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Featured Content Settings</CardTitle>
            <CardDescription className="mt-2">
              Manage the featured content displayed on the Reports page
            </CardDescription>
          </div>
          {featuredContent && (
            <div className="flex gap-4">
              <div className="text-center">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <TrendingUp className="h-4 w-4" />
                  Views
                </div>
                <Badge variant="secondary" className="mt-1">
                  {featuredContent.views || 0}
                </Badge>
              </div>
              <div className="text-center">
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MousePointerClick className="h-4 w-4" />
                  Clicks
                </div>
                <Badge variant="secondary" className="mt-1">
                  {featuredContent.clicks || 0}
                </Badge>
              </div>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Media */}
        {(featuredContent?.image_url || featuredContent?.video_url) && (
          <div className="space-y-2">
            <Label>Current Media</Label>
            <div className="relative h-48 w-full rounded-lg overflow-hidden border">
              {featuredContent.media_type === 'video' && featuredContent.video_url ? (
                <video
                  src={featuredContent.video_url}
                  className="h-full w-full object-cover"
                  controls
                  autoPlay
                  loop
                  muted
                />
              ) : featuredContent.image_url ? (
                <img
                  src={featuredContent.image_url}
                  alt="Featured content"
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>
          </div>
        )}

        {/* Media Upload */}
        <div className="space-y-2">
          <Label htmlFor="media">Upload Image or Video</Label>
          <div className="flex gap-2">
            <Input
              id="media"
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="flex-1"
            />
            <Button
              type="button"
              onClick={() => {
                console.log("Upload button clicked!");
                console.log("Selected file:", selectedFile);
                console.log("Featured content:", featuredContent);
                handleUploadImage();
              }}
              disabled={!selectedFile || uploadImage.isPending}
              className="shrink-0"
            >
              {uploadImage.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={testUpload}
              className="shrink-0"
            >
              Test
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Supports images (JPG, PNG, WebP) and videos (MP4, WebM)
          </p>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Featured Content"
          />
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Discover insights and analytics"
            rows={3}
          />
        </div>

        {/* Link URL */}
        <div className="space-y-2">
          <Label htmlFor="linkUrl">Link URL (opens in new window when clicked)</Label>
          <Input
            id="linkUrl"
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
          />
          <p className="text-xs text-muted-foreground">
            Optional: Add a URL to make the featured content clickable
          </p>
        </div>

        {/* Active Toggle */}
        <div className="flex items-center justify-between">
          <Label htmlFor="active">Display on Reports Page</Label>
          <Switch
            id="active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>

        {/* Preview Toggle */}
        <div className="flex items-center justify-between">
          <Label htmlFor="preview">Show Live Preview</Label>
          <Switch
            id="preview"
            checked={showPreview}
            onCheckedChange={setShowPreview}
          />
        </div>

        {/* Live Preview */}
        {showPreview && (
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Live Preview
            </Label>
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                {(previewUrl || featuredContent?.image_url || featuredContent?.video_url) ? (
                  <div className="relative h-64">
                    {(mediaType === 'video' || featuredContent?.media_type === 'video') ? (
                      <video
                        src={previewUrl || featuredContent?.video_url || ""}
                        className="h-full w-full object-cover"
                        autoPlay
                        loop
                        muted
                        controls
                      />
                    ) : (
                      <img
                        src={previewUrl || featuredContent?.image_url || ""}
                        alt="Preview"
                        className="h-full w-full object-cover animate-fade-in"
                        loading="lazy"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end pointer-events-none">
                      <div className="p-6 space-y-1 text-white">
                        <h3 className="text-lg font-semibold">{title || "Featured Content"}</h3>
                        <p className="text-sm">{description || "Discover insights and analytics"}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative h-64 bg-gradient-to-br from-primary/20 via-secondary/20 to-accent/20">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center space-y-2 p-6">
                        <h3 className="text-lg font-semibold">{title || "Featured Content"}</h3>
                        <p className="text-sm text-muted-foreground">
                          {description || "Discover insights and analytics"}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={updateContent.isPending}
          className="w-full"
        >
          {updateContent.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
