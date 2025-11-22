import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { BlueTealBackground } from "@/components/ui/animated-backgrounds/BlueTealBackground";
import { PurplePinkBackground } from "@/components/ui/animated-backgrounds/PurplePinkBackground";
import { GoldOrangeBackground } from "@/components/ui/animated-backgrounds/GoldOrangeBackground";

const cardVariants = cva(
  "rounded-lg border shadow-sm transition-all duration-300",
  {
    variants: {
      glassmorphism: {
        none: "bg-card text-card-foreground",
        "blue-teal": "glassmorphism-blue-teal text-foreground hover:shadow-[0_8px_32px_0_rgba(31,38,135,0.25),inset_0_1px_0_0_rgba(255,255,255,0.05)]",
        "purple-pink": "glassmorphism-purple-pink text-foreground hover:shadow-[0_8px_32px_0_rgba(168,85,247,0.25),inset_0_1px_0_0_rgba(255,255,255,0.05)]",
        "gold-orange": "glassmorphism-gold-orange text-foreground hover:shadow-[0_8px_32px_0_rgba(251,191,36,0.25),inset_0_1px_0_0_rgba(255,255,255,0.05)]",
      },
    },
    defaultVariants: {
      glassmorphism: "none",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, glassmorphism, children, ...props }, ref) => {
    const BackgroundComponent = 
      glassmorphism === "blue-teal" ? BlueTealBackground :
      glassmorphism === "purple-pink" ? PurplePinkBackground :
      glassmorphism === "gold-orange" ? GoldOrangeBackground :
      null;

    return (
      <div 
        ref={ref} 
        className={cn(cardVariants({ glassmorphism }), "relative overflow-hidden", className)} 
        {...props}
      >
        {BackgroundComponent && <BackgroundComponent />}
        <div className="relative z-10">
          {children}
        </div>
      </div>
    );
  }
);
Card.displayName = "Card";

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex flex-col space-y-1.5 p-6", className)} {...props} />
  ),
);
CardHeader.displayName = "CardHeader";

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-2xl font-semibold leading-none tracking-tight", className)} {...props} />
  ),
);
CardTitle.displayName = "CardTitle";

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("text-sm text-muted-foreground", className)} {...props} />
  ),
);
CardDescription.displayName = "CardDescription";

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn("p-6 pt-0", className)} {...props} />,
);
CardContent.displayName = "CardContent";

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("flex items-center p-6 pt-0", className)} {...props} />
  ),
);
CardFooter.displayName = "CardFooter";

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
