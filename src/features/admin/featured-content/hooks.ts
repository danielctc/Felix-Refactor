import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

type FeaturedContent = Tables<"featured_content">;

export const useFeaturedContent = () => {
  return useQuery({
    queryKey: ["featured-content"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("featured_content")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
};

// For public use - only active content
export const useActiveFeaturedContent = () => {
  return useQuery({
    queryKey: ["featured-content", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("featured_content")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
};

export const useAllFeaturedContent = () => {
  return useQuery({
    queryKey: ["featured-content", "all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("featured_content")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });
};

export const useUpdateFeaturedContent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"featured_content"> & { id: string }) => {
      const { data, error } = await supabase
        .from("featured_content")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-content"] });
      toast({
        title: "Success",
        description: "Featured content updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useCreateFeaturedContent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (content: TablesInsert<"featured_content">) => {
      const { data, error } = await supabase
        .from("featured_content")
        .insert(content)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-content"] });
      toast({
        title: "Success",
        description: "Featured content created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useUploadFeaturedImage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ file, contentId, mediaType }: { file: File; contentId: string; mediaType: 'image' | 'video' }) => {
      console.log("🚀 Starting upload:", {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        contentId,
        mediaType
      });

      // Check auth state
      const { data: { session } } = await supabase.auth.getSession();
      console.log("👤 Auth state:", {
        isAuthenticated: !!session,
        userId: session?.user?.id,
      });

      const fileExt = file.name.split(".").pop();
      const fileName = `${contentId}.${fileExt}`;
      const filePath = `${fileName}`;

      console.log("📁 Upload path:", filePath);

      // Upload to storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("featured-content")
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        console.error("❌ Upload error:", {
          message: uploadError.message,
          name: uploadError.name,
        });
        throw uploadError;
      }

      console.log("✅ Upload successful:", uploadData);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("featured-content")
        .getPublicUrl(filePath);

      console.log("🔗 Public URL:", publicUrl);

      // Update featured content with media URL
      const updateData = mediaType === 'video' 
        ? { video_url: publicUrl, image_url: null, media_type: 'video' }
        : { image_url: publicUrl, video_url: null, media_type: 'image' };

      console.log("💾 Updating database:", updateData);

      const { data: updateResult, error: updateError } = await supabase
        .from("featured_content")
        .update(updateData)
        .eq("id", contentId)
        .select()
        .single();

      if (updateError) {
        console.error("❌ Database update error:", updateError);
        throw new Error(`Database update failed: ${updateError.message}`);
      }

      if (!updateResult) {
        console.error("❌ No data returned from database update");
        throw new Error("Database update returned no data");
      }

      console.log("✅ Database updated successfully:", updateResult);

      return publicUrl;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["featured-content"] });
      toast({
        title: "Success",
        description: "Media uploaded successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
};

export const useTrackFeaturedContentView = () => {
  return useMutation({
    mutationFn: async (contentId: string) => {
      const { error } = await supabase.rpc("increment_featured_content_views", {
        content_id: contentId,
      });
      if (error) throw error;
    },
  });
};

export const useTrackFeaturedContentClick = () => {
  return useMutation({
    mutationFn: async (contentId: string) => {
      const { error } = await supabase.rpc("increment_featured_content_clicks", {
        content_id: contentId,
      });
      if (error) throw error;
    },
  });
};
