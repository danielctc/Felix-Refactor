import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface BentoComponent {
  id: string;
  component_id: string;
  label: string;
  route: string;
  display_order: number;
  grid_span: string;
  has_content: boolean;
  content_type: string;
  description: string;
  edit_route?: string;
  image_url?: string | null;
  image_alt?: string | null;
  video_url?: string | null;
  is_active: boolean;
  page_route: string;
}

export const useBentoLayout = (pageRoute: string = '/home') => {
  return useQuery({
    queryKey: ["bento-layout", pageRoute],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bento_layout")
        .select("*")
        .eq("is_active", true)
        .eq("page_route", pageRoute)
        .order("display_order", { ascending: true });

      if (error) {
        console.error("Error fetching bento layout:", error);
        throw error;
      }

      return data as BentoComponent[];
    },
  });
};

export const useUpdateBentoOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (components: BentoComponent[]) => {
      // Update each component's display_order
      const updates = components.map((component, index) =>
        supabase
          .from("bento_layout")
          .update({ display_order: index + 1 })
          .eq("component_id", component.component_id)
      );

      const results = await Promise.all(updates);
      
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        throw new Error("Failed to update some components");
      }

      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
      toast.success("Bento layout order saved successfully!");
    },
    onError: (error) => {
      console.error("Error updating bento layout:", error);
      toast.error("Failed to save bento layout order");
    },
  });
};

export const useUpdateBentoImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      componentId,
      file,
      imageAlt,
      videoUrl,
    }: {
      componentId: string;
      file: File;
      imageAlt: string;
      videoUrl?: string;
    }) => {
      // Upload image to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${componentId}-${Date.now()}.${fileExt}`;
      const filePath = `bento/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("bento-images")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("bento-images")
        .getPublicUrl(filePath);

      // Update bento_layout record
      const { error: updateError } = await supabase
        .from("bento_layout")
        .update({
          image_url: urlData.publicUrl,
          image_alt: imageAlt,
          video_url: videoUrl || null,
        })
        .eq("component_id", componentId);

      if (updateError) {
        throw new Error(`Database update failed: ${updateError.message}`);
      }

      return { imageUrl: urlData.publicUrl };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
    },
    onError: (error) => {
      console.error("Error uploading bento image:", error);
    },
  });
};
