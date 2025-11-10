import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { HeroArtwork } from "@/components/HeroArtwork";
import type { HeroArtworkSize } from "@/components/HeroArtwork";

interface BentoWithImageProps {
  imageUrl?: string;
  imageAlt?: string;
  videoUrl?: string;
  imagePosition?: 'left' | 'right' | 'top' | 'bottom';
  imageSize?: HeroArtworkSize;
  isLoading?: boolean;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  imageClassName?: string;
}

/**
 * Flexible bento component with configurable image placement
 * Handles responsive layouts and image positioning
 */
export function BentoWithImage({
  imageUrl,
  imageAlt = "Bento image",
  videoUrl,
  imagePosition = 'right',
  imageSize = 'square',
  isLoading = false,
  children,
  className,
  contentClassName,
  imageClassName
}: BentoWithImageProps) {
  
  const isHorizontal = imagePosition === 'left' || imagePosition === 'right';
  const imageFirst = imagePosition === 'left' || imagePosition === 'top';

  const containerClasses = cn(
    "rounded-3xl border bg-card/90 overflow-hidden shadow-md",
    isHorizontal ? "flex flex-col lg:flex-row" : "flex flex-col",
    className
  );

  const contentClasses = cn(
    "flex-1 p-6",
    contentClassName
  );

  const imageClasses = cn(
    isHorizontal ? "lg:w-2/5" : "w-full",
    imageClassName
  );

  const imageElement = (
    <div className={imageClasses}>
      <HeroArtwork
        imageUrl={imageUrl}
        videoUrl={videoUrl}
        imageAlt={imageAlt}
        isLoading={isLoading}
        size={imageSize}
        className="h-full w-full"
      />
    </div>
  );

  const contentElement = (
    <div className={contentClasses}>
      {children}
    </div>
  );

  return (
    <div className={containerClasses}>
      {imageFirst ? (
        <>
          {imageElement}
          {contentElement}
        </>
      ) : (
        <>
          {contentElement}
          {imageElement}
        </>
      )}
    </div>
  );
}
