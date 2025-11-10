import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export type HeroArtworkSize = "hero" | "wide" | "square" | "portrait" | "fill";

interface HeroArtworkProps {
  imageUrl?: string | null;
  videoUrl?: string | null;
  imageAlt?: string | null;
  isLoading?: boolean;
  size?: HeroArtworkSize;
  className?: string;
}

const DIMENSION_CLASSES: Record<HeroArtworkSize, string> = {
  hero: "aspect-[16/10] min-h-[14rem] lg:min-h-[18rem]",
  wide: "aspect-[16/9] min-h-[12rem] lg:min-h-[16rem]",
  square: "aspect-square min-h-[12rem]",
  portrait: "aspect-[3/4] min-h-[16rem] lg:min-h-[20rem]",
  fill: "min-h-[14rem] h-full",
};

export const HeroArtwork = ({
  imageUrl,
  videoUrl,
  imageAlt,
  isLoading,
  size = "hero",
  className,
}: HeroArtworkProps) => {
  const dimensions = DIMENSION_CLASSES[size];

  if (isLoading) {
    return <Skeleton className={cn("w-full rounded-3xl", dimensions, className)} />;
  }

  if (!imageUrl && !videoUrl) {
    return (
      <div
        className={cn(
          "flex w-full items-center justify-center rounded-3xl border border-dashed border-primary/30 bg-muted text-sm font-medium text-muted-foreground",
          dimensions,
          className,
        )}
      >
        Hero artwork coming soon
      </div>
    );
  }

  const containerClass = cn(
    "relative w-full overflow-hidden rounded-3xl border bg-muted",
    size === "fill" ? "min-h-[14rem]" : "",
    dimensions,
    className,
  );

  // Prioritize video over image if both are provided
  if (videoUrl) {
    const isDirectVideo = videoUrl.match(/\.(mp4|webm|mov|avi)(\?|$)/i);

    if (isDirectVideo) {
      return (
        <div className={containerClass}>
          <video
            src={videoUrl}
            title={imageAlt ?? "Canvas Lens hero video"}
            className="absolute inset-0 h-full w-full object-cover"
            controls
            playsInline
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-background/60 via-transparent to-background/20" />
        </div>
      );
    }

    return (
      <div className={containerClass}>
        <iframe
          src={videoUrl}
          title={imageAlt ?? "Canvas Lens hero video"}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-background/60 via-transparent to-background/20" />
      </div>
    );
  }

  return (
    <div className={containerClass}>
      <img
        src={imageUrl || undefined}
        alt={imageAlt ?? "Canvas Lens hero artwork"}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-background/60 via-transparent to-background/20" />
    </div>
  );
};
