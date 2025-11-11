import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useUpdatePartner } from "@/features/partners/hooks";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { PartnerRow } from "@/features/partners/hooks";
import { Pencil } from "lucide-react";

const partnerEditSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  website_url: z.string().url().optional().or(z.literal("")),
  category: z.string().optional(),
  tags: z.string().optional(),
  logo: z.any().optional(),
  keepExistingLogo: z.boolean().default(true),
});

type PartnerEditFormValues = z.infer<typeof partnerEditSchema>;

interface PartnerEditDialogProps {
  partner: PartnerRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PartnerEditDialog = ({ partner, open, onOpenChange }: PartnerEditDialogProps) => {
  const { mutate: updatePartner, isPending } = useUpdatePartner();
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const form = useForm<PartnerEditFormValues>({
    resolver: zodResolver(partnerEditSchema),
    defaultValues: {
      name: "",
      description: "",
      website_url: "",
      category: "",
      tags: "",
      keepExistingLogo: true,
    },
  });

  useEffect(() => {
    if (partner) {
      form.reset({
        name: partner.name,
        description: partner.description || "",
        website_url: partner.website_url || "",
        category: partner.category || "",
        tags: partner.tags?.join(", ") || "",
        keepExistingLogo: true,
      });
    }
  }, [partner, form]);

  const onSubmit = async (data: PartnerEditFormValues) => {
    if (!partner) return;

    let logoUrl = partner.logo_url;

    // Upload new logo if provided
    if (data.logo && data.logo[0] && !data.keepExistingLogo) {
      setUploadingLogo(true);
      const file = data.logo[0];
      const fileExt = file.name.split(".").pop();
      const fileName = `${partner.id}-${Date.now()}.${fileExt}`;
      const filePath = `partners/${fileName}`;

      // Delete old logo if exists
      if (partner.logo_url) {
        const oldPath = partner.logo_url.split("/").pop();
        if (oldPath) {
          await supabase.storage.from("partner-logos").remove([`partners/${oldPath}`]);
        }
      }

      const { error: uploadError, data: uploadData } = await supabase.storage
        .from("partner-logos")
        .upload(filePath, file);

      if (uploadError) {
        toast.error(`Failed to upload logo: ${uploadError.message}`);
        setUploadingLogo(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from("partner-logos")
        .getPublicUrl(filePath);

      logoUrl = publicUrlData.publicUrl;
      setUploadingLogo(false);
    } else if (!data.keepExistingLogo && !data.logo?.[0]) {
      // Remove logo if unchecked and no new file
      if (partner.logo_url) {
        const oldPath = partner.logo_url.split("/").pop();
        if (oldPath) {
          await supabase.storage.from("partner-logos").remove([`partners/${oldPath}`]);
        }
      }
      logoUrl = null;
    }

    const updates = {
      name: data.name,
      description: data.description || null,
      website_url: data.website_url || null,
      category: data.category || null,
      tags: data.tags
        ? data.tags.split(",").map((t) => t.trim()).filter(Boolean)
        : null,
      logo_url: logoUrl,
    };

    updatePartner(
      { id: partner.id, updates },
      {
        onSuccess: () => {
          toast.success("Partner updated successfully");
          onOpenChange(false);
          form.reset();
        },
        onError: (error) => {
          toast.error(`Failed to update partner: ${error.message}`);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5" />
            Edit Partner
          </DialogTitle>
          <DialogDescription>
            Update partner information and logo
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Partner Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Acme Corporation" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Brief description of the partner"
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="website_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website URL</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="https://example.com" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Technology, Services, etc." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tags"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tags (comma-separated)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="cloud, ai, devops" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Logo Section */}
            <div className="space-y-3 pt-4 border-t">
              <FormLabel>Partner Logo</FormLabel>
              
              {partner?.logo_url && (
                <div className="flex items-center gap-4">
                  <img
                    src={partner.logo_url}
                    alt={partner.name}
                    className="h-16 w-16 object-contain rounded border"
                  />
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="keepExistingLogo"
                      checked={form.watch("keepExistingLogo")}
                      onCheckedChange={(checked) =>
                        form.setValue("keepExistingLogo", checked as boolean)
                      }
                    />
                    <label
                      htmlFor="keepExistingLogo"
                      className="text-sm cursor-pointer"
                    >
                      Keep existing logo
                    </label>
                  </div>
                </div>
              )}

              <FormField
                control={form.control}
                name="logo"
                render={({ field: { onChange, value, ...field } }) => (
                  <FormItem>
                    <FormControl>
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onChange(e.target.files)}
                        disabled={form.watch("keepExistingLogo")}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending || uploadingLogo}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending || uploadingLogo}>
                {uploadingLogo ? "Uploading..." : isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
