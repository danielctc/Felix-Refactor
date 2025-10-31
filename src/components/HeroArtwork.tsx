import { Skeleton } from "@/components/ui/skeleton";

interface HeroArtworkProps {
  imageUrl?: string | null;
  imageAlt?: string | null;
  isLoading?: boolean;
}

export const HeroArtwork = ({ imageUrl, imageAlt, isLoading }: HeroArtworkProps) => {
  if (isLoading) {
    return <Skeleton className="h-56 w-full rounded-3xl md:h-64 lg:h-72" />;
  }

  if (!imageUrl) {
    return (
      <div className="flex h-56 w-full items-center justify-center rounded-3xl border border-dashed border-primary/30 bg-muted md:h-64 lg:h-72">
        <span className="text-sm font-medium text-muted-foreground">
          Hero artwork coming soon
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-56 w-full overflow-hidden rounded-3xl border bg-muted md:h-64 lg:h-72">
      <img
        src={imageUrl}
        alt={imageAlt ?? "Canvas Lens hero artwork"}
        className="h-full w-full object-cover"
        loading="lazy"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-background/60 via-transparent to-background/20" />
    </div>
  );
};
