import { PlayCircle, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface VideoGuideModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  videoUrl?: string;
}

export const VideoGuideModal = ({ open, onOpenChange, videoUrl }: VideoGuideModalProps) => {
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

    return url;
  };

  const embedUrl = videoUrl ? convertToEmbedUrl(videoUrl) : "";
  const isDirectVideo = embedUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl p-0">
        <div className="relative">
          <button
            onClick={() => onOpenChange(false)}
            className="absolute right-4 top-4 z-10 rounded-full bg-background/80 p-2 backdrop-blur-sm transition-colors hover:bg-background"
          >
            <X className="h-4 w-4" />
            <span className="sr-only">Close</span>
          </button>

          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <PlayCircle className="h-5 w-5 text-primary" />
              Video Guide: Getting Started with Canvas Lens
            </DialogTitle>
            <DialogDescription>
              Learn how to build powerful technology reports in minutes
            </DialogDescription>
          </DialogHeader>

          <div className="aspect-video w-full bg-muted">
            {embedUrl ? (
              isDirectVideo ? (
                <video
                  src={embedUrl}
                  title="Canvas Lens Video Guide"
                  className="h-full w-full"
                  controls
                  playsInline
                />
              ) : (
                <iframe
                  src={embedUrl}
                  title="Canvas Lens Video Guide"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-center">
                <div className="space-y-2">
                  <PlayCircle className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Video guide will be available here
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
