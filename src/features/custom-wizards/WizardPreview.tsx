import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DynamicWizardForm } from "./DynamicWizardForm";

interface WizardPreviewProps {
  schema: any;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const WizardPreview = ({ schema, name, open, onOpenChange }: WizardPreviewProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview: {name}</DialogTitle>
          <DialogDescription>
            This is how the wizard will appear to users. Test the form fields and validation.
          </DialogDescription>
        </DialogHeader>
        <DynamicWizardForm 
          schema={schema} 
          onSubmit={(data) => console.log("Preview submission:", data)}
          preview
        />
      </DialogContent>
    </Dialog>
  );
};
