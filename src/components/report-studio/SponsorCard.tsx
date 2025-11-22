import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink } from "lucide-react";

interface SponsorCardProps {
  title: string;
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  placement?: string;
}

export function SponsorCard({ title, description, imageUrl, linkUrl, placement }: SponsorCardProps) {
  const glassmorphism = useMemo(() => {
    const variants = ['blue-teal', 'purple-pink', 'gold-orange'] as const;
    return variants[Math.floor(Math.random() * variants.length)];
  }, []);

  const CardWrapper = linkUrl ? 'a' : 'div';
  const cardProps = linkUrl ? {
    href: linkUrl,
    target: "_blank",
    rel: "noopener noreferrer",
    className: "block transition-transform hover:scale-[1.02]"
  } : {};

  return (
    <CardWrapper {...cardProps}>
      <Card glassmorphism={glassmorphism}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <Badge variant="secondary" className="mb-2 text-xs">
                Sponsored
              </Badge>
              <CardTitle className="text-lg flex items-center gap-2">
                {title}
                {linkUrl && <ExternalLink className="h-4 w-4 text-muted-foreground" />}
              </CardTitle>
            </div>
          </div>
          {description && (
            <CardDescription className="mt-2">
              {description}
            </CardDescription>
          )}
        </CardHeader>
        {imageUrl && (
          <CardContent>
            <img 
              src={imageUrl} 
              alt={title}
              className="w-full h-auto rounded-lg object-cover"
            />
          </CardContent>
        )}
      </Card>
    </CardWrapper>
  );
}
