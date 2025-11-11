import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBentoLayout, useUpdateBentoImage } from "@/features/bento-layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Image, Video, Upload } from "lucide-react";
import { toast } from "sonner";

const AdminBentoImageManager = () => {
  const { data: bentoLayout, isLoading } = useBentoLayout();
  const { mutate: updateImage, isPending } = useUpdateBentoImage();
  const [uploading, setUploading] = useState<string | null>(null);

  const imageComponents = bentoLayout?.filter(
    (c) => c.content_type === "image" || c.content_type === "hero"
  );

  const handleImageUpload = async (
    componentId: string,
    file: File,
    imageAlt: string,
    videoUrl?: string
  ) => {
    setUploading(componentId);
    
    updateImage(
      { componentId, file, imageAlt, videoUrl },
      {
        onSuccess: () => {
          toast.success("Image uploaded successfully");
          setUploading(null);
        },
        onError: (error) => {
          toast.error(`Failed to upload image: ${error.message}`);
          setUploading(null);
        },
      }
    );
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Bento Image Manager"
        description="Upload and manage images for each bento component on the dashboard"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Bento Images" },
        ]}
      >
        <div className="space-y-6">
          {isLoading ? (
            <>
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </>
          ) : imageComponents?.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center">
                <p className="text-muted-foreground">No image components found</p>
              </CardContent>
            </Card>
          ) : (
            imageComponents?.map((component) => (
              <BentoImageCard
                key={component.id}
                component={component}
                onUpload={handleImageUpload}
                isUploading={uploading === component.component_id}
                isDisabled={isPending}
              />
            ))
          )}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
};

interface BentoImageCardProps {
  component: any;
  onUpload: (componentId: string, file: File, imageAlt: string, videoUrl?: string) => void;
  isUploading: boolean;
  isDisabled: boolean;
}

const BentoImageCard = ({ component, onUpload, isUploading, isDisabled }: BentoImageCardProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageAlt, setImageAlt] = useState(component.image_alt || "");
  const [videoUrl, setVideoUrl] = useState(component.video_url || "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = () => {
    if (!selectedFile) {
      toast.error("Please select an image file");
      return;
    }
    if (!imageAlt.trim()) {
      toast.error("Please provide alt text for accessibility");
      return;
    }
    
    onUpload(component.component_id, selectedFile, imageAlt, videoUrl || undefined);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {component.content_type === "hero" ? (
            <Video className="h-5 w-5" />
          ) : (
            <Image className="h-5 w-5" />
          )}
          {component.label}
        </CardTitle>
        <CardDescription>{component.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          {/* Current Image Preview */}
          <div>
            <Label>Current Image</Label>
            {component.image_url ? (
              <img
                src={component.image_url}
                alt={component.image_alt || component.label}
                className="mt-2 h-48 w-full rounded-lg object-cover border"
              />
            ) : (
              <div className="mt-2 h-48 w-full rounded-lg border-2 border-dashed flex items-center justify-center text-muted-foreground">
                No image set
              </div>
            )}
          </div>

          {/* New Image Preview */}
          <div>
            <Label>New Image Preview</Label>
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview"
                className="mt-2 h-48 w-full rounded-lg object-cover border"
              />
            ) : (
              <div className="mt-2 h-48 w-full rounded-lg border-2 border-dashed flex items-center justify-center text-muted-foreground">
                Select an image to preview
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <Label htmlFor={`file-${component.id}`}>Upload New Image</Label>
            <Input
              id={`file-${component.id}`}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={isDisabled}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor={`alt-${component.id}`}>Alt Text (Required for Accessibility)</Label>
            <Input
              id={`alt-${component.id}`}
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              placeholder="Describe the image for screen readers"
              disabled={isDisabled}
              className="mt-2"
            />
          </div>

          {component.content_type === "hero" && (
            <div>
              <Label htmlFor={`video-${component.id}`}>Video URL (Optional)</Label>
              <Input
                id={`video-${component.id}`}
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                disabled={isDisabled}
                className="mt-2"
              />
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={isDisabled || isUploading || !selectedFile}
            className="w-full"
          >
            {isUploading ? (
              <>Uploading and Saving...</>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                Save Image
              </>
            )}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Clicking "Save Image" uploads to storage and updates the database
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminBentoImageManager;
