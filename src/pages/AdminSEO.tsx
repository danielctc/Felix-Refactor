import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Search, Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SEOSetting {
  id: string;
  page_path: string;
  title: string | null;
  description: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  twitter_card: string | null;
  twitter_site: string | null;
  keywords: string[] | null;
  canonical_url: string | null;
  robots: string | null;
}

export default function AdminSEO() {
  const [searchQuery, setSearchQuery] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedSetting, setSelectedSetting] = useState<SEOSetting | null>(null);
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ["seo-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("seo_settings")
        .select("*")
        .order("page_path");
      
      if (error) throw error;
      return data as SEOSetting[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Omit<SEOSetting, 'id' | 'created_at' | 'updated_at'>) => {
      const { error } = await supabase
        .from("seo_settings")
        .insert([data]);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
      toast.success("SEO settings created");
      setEditDialogOpen(false);
      setSelectedSetting(null);
    },
    onError: (error) => {
      toast.error(`Failed to create: ${error.message}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<SEOSetting> }) => {
      const { error } = await supabase
        .from("seo_settings")
        .update(data)
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
      toast.success("SEO settings updated");
      setEditDialogOpen(false);
      setSelectedSetting(null);
    },
    onError: (error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("seo_settings")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seo-settings"] });
      toast.success("SEO settings deleted");
    },
    onError: (error) => {
      toast.error(`Failed to delete: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const keywords = formData.get("keywords") as string;
    const data = {
      page_path: formData.get("page_path") as string,
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      og_title: formData.get("og_title") as string,
      og_description: formData.get("og_description") as string,
      og_image: formData.get("og_image") as string,
      twitter_card: formData.get("twitter_card") as string,
      twitter_site: formData.get("twitter_site") as string,
      keywords: keywords ? keywords.split(",").map(k => k.trim()) : [],
      canonical_url: formData.get("canonical_url") as string,
      robots: formData.get("robots") as string,
    };

    if (selectedSetting) {
      updateMutation.mutate({ id: selectedSetting.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredSettings = settings?.filter(s =>
    s.page_path.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">SEO Management</h1>
            <p className="text-muted-foreground">Manage page titles, meta descriptions, and social tags</p>
          </div>
          <Button onClick={() => {
            setSelectedSetting(null);
            setEditDialogOpen(true);
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Page
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>SEO Settings</CardTitle>
            <CardDescription>Configure meta tags for each page</CardDescription>
            <div className="flex items-center gap-2 mt-4">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by page path or title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-sm"
              />
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Page Path</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center">Loading...</TableCell>
                  </TableRow>
                )}
                {filteredSettings?.map((setting) => (
                  <TableRow key={setting.id}>
                    <TableCell className="font-mono text-sm">{setting.page_path}</TableCell>
                    <TableCell>{setting.title || "—"}</TableCell>
                    <TableCell className="max-w-md truncate">{setting.description || "—"}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedSetting(setting);
                          setEditDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (confirm("Delete this SEO configuration?")) {
                            deleteMutation.mutate(setting.id);
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedSetting ? "Edit SEO Settings" : "Add SEO Settings"}</DialogTitle>
              <DialogDescription>
                Configure meta tags, Open Graph, and Twitter Card settings for this page
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="page_path">Page Path *</Label>
                <Input
                  id="page_path"
                  name="page_path"
                  defaultValue={selectedSetting?.page_path}
                  placeholder="/about"
                  required
                  disabled={!!selectedSetting}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Page Title</Label>
                  <Input
                    id="title"
                    name="title"
                    defaultValue={selectedSetting?.title || ""}
                    placeholder="My Awesome Page"
                  />
                </div>
                <div>
                  <Label htmlFor="canonical_url">Canonical URL</Label>
                  <Input
                    id="canonical_url"
                    name="canonical_url"
                    defaultValue={selectedSetting?.canonical_url || ""}
                    placeholder="https://example.com/page"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="description">Meta Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={selectedSetting?.description || ""}
                  placeholder="A brief description of the page (max 160 characters)"
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="keywords">Keywords (comma separated)</Label>
                <Input
                  id="keywords"
                  name="keywords"
                  defaultValue={selectedSetting?.keywords?.join(", ") || ""}
                  placeholder="cloud, technology, reports"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="og_title">Open Graph Title</Label>
                  <Input
                    id="og_title"
                    name="og_title"
                    defaultValue={selectedSetting?.og_title || ""}
                    placeholder="Title for social media"
                  />
                </div>
                <div>
                  <Label htmlFor="og_image">Open Graph Image</Label>
                  <Input
                    id="og_image"
                    name="og_image"
                    defaultValue={selectedSetting?.og_image || ""}
                    placeholder="https://example.com/image.png"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="og_description">Open Graph Description</Label>
                <Textarea
                  id="og_description"
                  name="og_description"
                  defaultValue={selectedSetting?.og_description || ""}
                  placeholder="Description for social media previews"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="twitter_card">Twitter Card Type</Label>
                  <Input
                    id="twitter_card"
                    name="twitter_card"
                    defaultValue={selectedSetting?.twitter_card || "summary_large_image"}
                    placeholder="summary_large_image"
                  />
                </div>
                <div>
                  <Label htmlFor="twitter_site">Twitter Site Handle</Label>
                  <Input
                    id="twitter_site"
                    name="twitter_site"
                    defaultValue={selectedSetting?.twitter_site || ""}
                    placeholder="@yoursite"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="robots">Robots Meta</Label>
                <Input
                  id="robots"
                  name="robots"
                  defaultValue={selectedSetting?.robots || "index, follow"}
                  placeholder="index, follow"
                />
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {selectedSetting ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
