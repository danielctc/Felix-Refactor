import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDeletePartner } from "@/features/partners/hooks";
import { toast } from "sonner";
import type { PartnerRow } from "@/features/partners/hooks";

interface PartnerDeleteDialogProps {
  partner: PartnerRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PartnerDeleteDialog = ({
  partner,
  open,
  onOpenChange,
}: PartnerDeleteDialogProps) => {
  const { mutate: deletePartner, isPending } = useDeletePartner();

  const handleDelete = () => {
    if (!partner) return;

    deletePartner(partner.id, {
      onSuccess: () => {
        toast.success("Partner deleted successfully");
        onOpenChange(false);
      },
      onError: (error) => {
        toast.error(`Failed to delete partner: ${error.message}`);
      },
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Partner</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>{partner?.name}</strong>? This action cannot
            be undone. The partner's logo will also be removed from storage.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting..." : "Delete Partner"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
