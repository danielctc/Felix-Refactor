import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Coins } from "lucide-react";

interface CreditsManagerProps {
  userId: string;
  userName: string;
  currentCredits: number | null;
  onUpdate: (userId: string, credits: number) => Promise<void>;
  isUpdating: boolean;
}

export const CreditsManager = ({
  userId,
  userName,
  currentCredits,
  onUpdate,
  isUpdating,
}: CreditsManagerProps) => {
  const [open, setOpen] = useState(false);
  const [credits, setCredits] = useState<string>(String(currentCredits ?? 10));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const numCredits = parseInt(credits, 10);
    if (isNaN(numCredits) || numCredits < 0) return;

    try {
      await onUpdate(userId, numCredits);
      setOpen(false);
    } catch (error) {
      // Error handling done by parent
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Coins className="h-4 w-4" />
          {currentCredits !== null ? (
            <Badge variant="secondary">{currentCredits}</Badge>
          ) : (
            <Badge variant="outline">Not set</Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Manage credits</DialogTitle>
            <DialogDescription>
              Adjust report generation credits for <span className="font-medium">{userName}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="credits">Credits</Label>
              <Input
                id="credits"
                type="number"
                min="0"
                step="1"
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                placeholder="10"
                disabled={isUpdating}
              />
              <p className="text-xs text-muted-foreground">
                Number of reports this user can generate. Set to 0 to prevent report generation.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isUpdating}>
              Cancel
            </Button>
            <Button type="submit" disabled={isUpdating}>
              {isUpdating ? "Updating..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
