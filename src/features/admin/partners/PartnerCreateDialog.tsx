import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { infer as ZodInfer } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { useCreatePartner } from "@/features/partners";
import type { TablesInsert } from "@/integrations/supabase/types";
import { toast } from "sonner";

const LOGO_BUCKET = "partner-logos";

const partnerFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  website_url: z.string().optional(),
  category: z.string().optional(),
  tags: z.string().optional(),
  logo: z
    .any()
    .optional()
    .refine((fileList) => {
      if (!fileList) return true;
      if (typeof FileList === "undefined") return true;
      return fileList instanceof FileList && fileList.length <= 1;
    }, "Please select a single file"),
});

const defaultValues = {
  name: "",
  description: "",
  website_url: "",
  category: "",
  tags: "",
};

type PartnerFormValues = ZodInfer<typeof partnerFormSchema>;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const splitToList = (value?: string | null) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const resolveFileExtension = (fileName: string) => {
  const segments = fileName.split(".");
  if (segments.length <= 1) return "png";
  return segments.pop()?.toLowerCase() || "png";
};

export const PartnerCreateDialog = () => {
  const [open, setOpen] = useState(false);
  const form = useForm<PartnerFormValues>({
    resolver: zodResolver(partnerFormSchema),
    defaultValues,
  });
  const createPartner = useCreatePartner();

  useEffect(() => {
    if (!open) {
      form.reset(defaultValues);
    }
  }, [open, form]);

  const isSubmitting = form.formState.isSubmitting || createPartner.isPending;

  const uploadHint = useMemo(
    () =>
      "Upload a partner logo (PNG, JPG, or SVG). Recommended size 240x240 or smaller.",
    [],
  );

  const onSubmit = async (values: PartnerFormValues) => {
    try {
      const trimmedName = values.name.trim();
      const tags = splitToList(values.tags);

      let logoUrl: string | null = null;
      const fileList = values.logo as FileList | undefined;

      if (fileList && fileList.length > 0) {
        const file = fileList[0];
        const fileExtension = resolveFileExtension(file.name);
        const filePath = `partners/${slugify(trimmedName)}-${Date.now()}.${fileExtension}`;

        const { error: uploadError } = await supabase.storage
          .from(LOGO_BUCKET)
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: true,
          });

        if (uploadError) {
          throw uploadError;
        }

        const { data: publicUrlData } =
          supabase.storage.from(LOGO_BUCKET).getPublicUrl(filePath);

        logoUrl = publicUrlData.publicUrl ?? null;
      }

      const payload: TablesInsert<"partners"> = {
        name: trimmedName,
        description: values.description?.trim() || null,
        website_url: values.website_url?.trim() || null,
        category: values.category?.trim() || null,
        tags: tags.length > 0 ? tags : null,
        logo_url: logoUrl,
        is_active: true,
        last_active_at: new Date().toISOString(),
      };

      await createPartner.mutateAsync(payload);
      toast.success("Partner created successfully");
      setOpen(false);
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error &&
        typeof (error as { message?: unknown }).message === "string"
          ? ((error as { message: string }).message ?? "Failed to create partner")
          : "Failed to create partner";

      console.error("Failed to create partner", error);
      toast.error(message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">New partner</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a partner</DialogTitle>
          <DialogDescription>
            Provide key details for the partner. A slug will be generated from the
            name if left blank.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col">
            <ScrollArea className="max-h-[60vh] pr-4">
              <div className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Acme Consulting" {...field} />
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
                          rows={3}
                          placeholder="Short overview of the partner's services"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="website_url"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Website</FormLabel>
                        <FormControl>
                          <Input placeholder="https://acme.example" {...field} />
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
                          <Input placeholder="Consulting, Technology" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="tags"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tags</FormLabel>
                      <FormControl>
                        <Input placeholder="AI, Automation, Cloud" {...field} />
                      </FormControl>
                      <FormDescription>Comma-separated list of tags.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field }) => {
                    const selectedFile =
                      typeof FileList !== "undefined" && field.value instanceof FileList
                        ? field.value.item(0)
                        : undefined;

                    return (
                      <FormItem>
                        <FormLabel>Logo</FormLabel>
                        <FormControl>
                          <Input
                            type="file"
                            accept="image/png,image/jpeg,image/svg+xml"
                            onChange={(event) => field.onChange(event.target.files)}
                            onBlur={field.onBlur}
                            ref={field.ref}
                          />
                        </FormControl>
                        <FormDescription>
                          {selectedFile ? `Selected: ${selectedFile.name}` : uploadHint}
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>
            </ScrollArea>
            <DialogFooter className="mt-6">
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Create partner"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
