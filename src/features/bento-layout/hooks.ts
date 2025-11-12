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
        // Check for RLS policy violations
        const rlsErrors = errors.filter(r => r.error?.code === '42501');
        if (rlsErrors.length > 0) {
          throw new Error("Permission denied: You don't have access to update the layout. Please check your admin privileges.");
        }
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
      const errorMessage = error instanceof Error ? error.message : "Failed to save bento layout order";
      toast.error(errorMessage);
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
        // Check for storage permission errors
        if (uploadError.message.includes('policy')) {
          throw new Error("Permission denied: You don't have access to upload images. Please check your admin privileges.");
        }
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
        // Check for RLS policy violations
        if (updateError.code === '42501') {
          throw new Error("Permission denied: You don't have access to update the layout. Please check your admin privileges.");
        }
        throw new Error(`Database update failed: ${updateError.message}`);
      }

      return { imageUrl: urlData.publicUrl };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
    },
    onError: (error) => {
      console.error("Error uploading bento image:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to upload image";
      toast.error(errorMessage);
    },
  });
};

export const useDuplicateBentoComponent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (componentId: string) => {
      const { data: original, error: fetchError } = await supabase
        .from("bento_layout")
        .select("*")
        .eq("id", componentId)
        .single();

      if (fetchError) throw fetchError;

      const { data: maxOrder } = await supabase
        .from("bento_layout")
        .select("display_order")
        .eq("page_route", original.page_route)
        .order("display_order", { ascending: false })
        .limit(1)
        .single();

      const { data: duplicate, error: insertError } = await supabase
        .from("bento_layout")
        .insert({
          component_id: `${original.component_id}-copy-${Date.now()}`,
          label: `${original.label} (Copy)`,
          route: original.route,
          display_order: (maxOrder?.display_order || 0) + 1,
          grid_span: original.grid_span,
          has_content: original.has_content,
          content_type: original.content_type,
          description: original.description,
          edit_route: original.edit_route,
          image_url: original.image_url,
          image_alt: original.image_alt,
          video_url: original.video_url,
          is_active: false,
          page_route: original.page_route,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      return duplicate;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
      toast.success("Component duplicated! It's inactive - configure and enable it.");
    },
    onError: (error) => {
      console.error("Error duplicating component:", error);
      toast.error("Failed to duplicate component");
    },
  });
};

export interface LayoutTemplate {
  id: string;
  name: string;
  description: string | null;
  page_route: string;
  layout_data: BentoComponent[];
  is_active: boolean;
  is_public: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export const useLayoutTemplates = (pageRoute: string = '/home') => {
  return useQuery({
    queryKey: ["layout-templates", pageRoute],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("layout_templates" as any)
        .select("*")
        .eq("page_route", pageRoute)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as unknown as LayoutTemplate[];
    },
  });
};

export const useSaveLayoutTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      name,
      description,
      pageRoute,
      layout,
    }: {
      name: string;
      description?: string;
      pageRoute: string;
      layout: BentoComponent[];
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from("layout_templates" as any)
        .insert({
          name,
          description: description || null,
          page_route: pageRoute,
          layout_data: layout,
          is_active: true,
          is_public: false,
          created_by: user?.id || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["layout-templates"] });
      toast.success("Layout template saved!");
    },
    onError: (error) => {
      console.error("Error saving template:", error);
      toast.error("Failed to save template");
    },
  });
};

export const useApplyLayoutTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      templateId,
      pageRoute,
    }: {
      templateId: string;
      pageRoute: string;
    }) => {
      const { data: template, error: fetchError } = await supabase
        .from("layout_templates" as any)
        .select("*")
        .eq("id", templateId)
        .single();

      if (fetchError) throw fetchError;

      const layoutData = (template as any).layout_data as any[];

      const { error: deleteError } = await supabase
        .from("bento_layout")
        .delete()
        .eq("page_route", pageRoute);

      if (deleteError) throw deleteError;

      const componentsToInsert = layoutData.map((comp, index) => ({
        component_id: comp.component_id || `component-${Date.now()}-${index}`,
        label: comp.label,
        route: comp.route || '/',
        display_order: index + 1,
        grid_span: comp.grid_span,
        has_content: comp.has_content ?? true,
        content_type: comp.content_type,
        description: comp.description || '',
        edit_route: comp.edit_route,
        image_url: comp.image_url,
        image_alt: comp.image_alt,
        video_url: comp.video_url,
        is_active: comp.is_active ?? true,
        page_route: pageRoute,
      }));

      const { error: insertError } = await supabase
        .from("bento_layout")
        .insert(componentsToInsert);

      if (insertError) throw insertError;
      return template;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bento-layout"] });
      toast.success("Template applied successfully!");
    },
    onError: (error) => {
      console.error("Error applying template:", error);
      toast.error("Failed to apply template");
    },
  });
};

export const useDeleteLayoutTemplate = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (templateId: string) => {
      const { error } = await supabase
        .from("layout_templates" as any)
        .delete()
        .eq("id", templateId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["layout-templates"] });
      toast.success("Template deleted");
    },
    onError: (error) => {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
    },
  });
};
