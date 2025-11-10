import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Upload, Loader2 } from "lucide-react";
import {
  useFeaturedContent,
  useUpdateFeaturedContent,
  useUploadFeaturedImage,
} from "./hooks";

export const FeaturedContentManager = () => {
  const { data: featuredContent, isPending } = useFeaturedContent();
  const updateContent = useUpdateFeaturedContent();
  const uploadImage = useUploadFeaturedImage();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Sync form state with fetched data
  useEffect(() => {
    if (featuredContent) {
      setTitle(featuredContent.title);
      setDescription(featuredContent.description);
      setIsActive(featuredContent.is_active);
    }
  }, [featuredContent]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadImage = async () => {
    if (!selectedFile || !featuredContent) return;

    await uploadImage.mutateAsync({
      file: selectedFile,
      contentId: featuredContent.id,
    });

    setSelectedFile(null);
  };

  const handleSave = async () => {
    if (!featuredContent) return;

    await updateContent.mutateAsync({
      id: featuredContent.id,
      title,
      description,
      is_active: isActive,
    });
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
        <CardTitle>Featured Content Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Image */}
        {featuredContent?.image_url && (
          <div className="space-y-2">
            <Label>Current Image</Label>
            <div className="relative h-48 w-full rounded-lg overflow-hidden border">
              <img
                src={featuredContent.image_url}
                alt="Featured content"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Image Upload */}
        <div className="space-y-2">
          <Label htmlFor="image">Upload New Image</Label>
          <div className="flex gap-2">
            <Input
              id="image"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="flex-1"
            />
            <Button
              onClick={handleUploadImage}
              disabled={!selectedFile || uploadImage.isPending}
            >
              {uploadImage.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
            </Button>
          </div>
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

        {/* Active Toggle */}
        <div className="flex items-center justify-between">
          <Label htmlFor="active">Display on Reports Page</Label>
          <Switch
            id="active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>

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
