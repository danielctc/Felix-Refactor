import { ReactNode, useMemo } from "react";
import { cn } from "@/lib/utils";
import { HeroArtwork } from "@/components/HeroArtwork";
import type { HeroArtworkSize } from "@/components/HeroArtwork";
import { BlueTealBackground } from "@/components/ui/animated-backgrounds/BlueTealBackground";
import { PurplePinkBackground } from "@/components/ui/animated-backgrounds/PurplePinkBackground";
import { GoldOrangeBackground } from "@/components/ui/animated-backgrounds/GoldOrangeBackground";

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
  glassmorphism?: 'blue-teal' | 'purple-pink' | 'gold-orange';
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
  imageClassName,
  glassmorphism
}: BentoWithImageProps) {
  
  const randomGlassmorphism = useMemo(() => {
    if (glassmorphism) return glassmorphism;
    const variants = ['blue-teal', 'purple-pink', 'gold-orange'] as const;
    return variants[Math.floor(Math.random() * variants.length)];
  }, [glassmorphism]);

  const BackgroundComponent = 
    randomGlassmorphism === "blue-teal" ? BlueTealBackground :
    randomGlassmorphism === "purple-pink" ? PurplePinkBackground :
    GoldOrangeBackground;

  const isHorizontal = imagePosition === 'left' || imagePosition === 'right';
  const imageFirst = imagePosition === 'left' || imagePosition === 'top';

  const glassClasses = {
    'blue-teal': 'glassmorphism-blue-teal',
    'purple-pink': 'glassmorphism-purple-pink',
    'gold-orange': 'glassmorphism-gold-orange',
  };

  const containerClasses = cn(
    "rounded-3xl overflow-hidden transition-all duration-300 relative",
    glassClasses[randomGlassmorphism],
    "hover:shadow-[0_8px_32px_0_rgba(31,38,135,0.25),inset_0_1px_0_0_rgba(255,255,255,0.05)]",
    isHorizontal ? "flex flex-col lg:flex-row" : "flex flex-col",
    className
  );

  const contentClasses = cn(
    "flex-1 p-6 relative z-10",
    contentClassName
  );

  const imageClasses = cn(
    isHorizontal ? "lg:w-2/5" : "w-full",
    "relative z-10",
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
      <BackgroundComponent />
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
