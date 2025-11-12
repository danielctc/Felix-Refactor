import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWizardFavorites } from "./useWizardFavorites";
import { cn } from "@/lib/utils";

interface WizardFavoriteButtonProps {
  wizardId: string;
  className?: string;
}

export const WizardFavoriteButton = ({ wizardId, className }: WizardFavoriteButtonProps) => {
  const { isFavorite, toggleFavorite } = useWizardFavorites();
  const favorite = isFavorite(wizardId);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleFavorite({ wizardId, isFavorite: !favorite });
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleClick}
      className={cn("h-8 w-8", className)}
      title={favorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart
        className={cn(
          "h-4 w-4 transition-colors",
          favorite ? "fill-red-500 text-red-500" : "text-muted-foreground hover:text-red-500"
        )}
      />
    </Button>
  );
};
