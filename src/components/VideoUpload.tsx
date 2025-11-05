import { useState } from "react";
import { Upload, Link, X, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface VideoUploadProps {
  onVideoChange: (videoUrl: string | null) => void;
  currentVideoUrl?: string | null;
}

export const VideoUpload = ({ onVideoChange, currentVideoUrl }: VideoUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [embedUrl, setEmbedUrl] = useState(currentVideoUrl || "");

  const convertToEmbedUrl = (url: string): string => {
    // YouTube
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`;
    }

    // Vimeo
    const vimeoRegex = /vimeo\.com\/(\d+)/;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }

    // Already an embed URL or other format
    return url;
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (100MB)
    if (file.size > 104857600) {
      toast.error("Video must be less than 100MB");
      return;
    }

    // Validate file type
    const allowedTypes = ["video/mp4", "video/webm", "video/quicktime", "video/x-msvideo"];
    if (!allowedTypes.includes(file.type)) {
      toast.error("Please upload MP4, WebM, MOV, or AVI files");
      return;
    }

    setUploading(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        toast.error("You must be logged in to upload videos");
        return;
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${userData.user.id}/${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage
        .from("videos")
        .upload(fileName, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from("videos")
        .getPublicUrl(data.path);

      onVideoChange(urlData.publicUrl);
      toast.success("Video uploaded successfully");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Failed to upload video");
    } finally {
      setUploading(false);
    }
  };

  const handleEmbedSubmit = () => {
    if (!embedUrl.trim()) {
      onVideoChange(null);
      return;
    }

    const convertedUrl = convertToEmbedUrl(embedUrl.trim());
    onVideoChange(convertedUrl);
    toast.success("Video link added");
  };

  const handleRemove = () => {
    setEmbedUrl("");
    onVideoChange(null);
    toast.success("Video removed");
  };

  return (
    <div className="space-y-4">
      <Tabs defaultValue="embed" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="embed">
            <Link className="mr-2 h-4 w-4" />
            Embed Link
          </TabsTrigger>
          <TabsTrigger value="upload">
            <Upload className="mr-2 h-4 w-4" />
            Upload
          </TabsTrigger>
        </TabsList>

        <TabsContent value="embed" className="space-y-4">
          <div className="space-y-2">
            <Label>Video URL (YouTube, Vimeo, or direct link)</Label>
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder="https://youtube.com/watch?v=..."
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
              />
              <Button onClick={handleEmbedSubmit} size="sm">
                Add
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Supports YouTube, Vimeo, and direct video URLs
            </p>
          </div>
        </TabsContent>

        <TabsContent value="upload" className="space-y-4">
          <div className="space-y-2">
            <Label>Upload Video File</Label>
            <div className="flex items-center gap-2">
              <Input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-msvideo"
                onChange={handleFileUpload}
                disabled={uploading}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Max 100MB. Supported: MP4, WebM, MOV, AVI
            </p>
          </div>
        </TabsContent>
      </Tabs>

      {currentVideoUrl && (
        <div className="rounded-lg border bg-muted/50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Video attached</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemove}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="mt-2 aspect-video w-full overflow-hidden rounded-md bg-background">
            <iframe
              src={currentVideoUrl}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};
