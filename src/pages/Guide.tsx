import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ChevronRight, Home, BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { VideoGuideModal } from "@/components/VideoGuideModal";

interface GuideSection {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  display_order: number;
  admin_only: boolean;
}

interface GuidePage {
  id: string;
  section_id: string;
  title: string;
  slug: string;
  content: string;
  video_url: string | null;
  display_order: number;
  admin_only: boolean;
}

export default function Guide() {
  const { sectionSlug, pageSlug } = useParams();
  const navigate = useNavigate();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const { data: sections } = useQuery({
    queryKey: ["guide-sections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guide_sections")
        .select("*")
        .eq("is_active", true)
        .order("display_order");
      if (error) throw error;
      return data as GuideSection[];
    },
  });

  const { data: pages } = useQuery({
    queryKey: ["guide-pages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guide_pages")
        .select("*")
        .eq("is_active", true)
        .order("display_order");
      if (error) throw error;
      return data as GuidePage[];
    },
  });

  const currentPage = pages?.find(
    (p) =>
      p.slug === pageSlug &&
      sections?.find((s) => s.id === p.section_id)?.slug === sectionSlug
  );

  const currentSection = sections?.find((s) => s.slug === sectionSlug);

  // Redirect to first page if no page is selected
  useEffect(() => {
    if (!sectionSlug && sections && sections.length > 0) {
      const firstSection = sections[0];
      const firstPage = pages?.find((p) => p.section_id === firstSection.id);
      if (firstPage) {
        navigate(`/guide/${firstSection.slug}/${firstPage.slug}`, { replace: true });
      }
    }
  }, [sections, pages, sectionSlug, navigate]);

  const groupedPages = sections?.reduce((acc, section) => {
    acc[section.id] = pages?.filter((p) => p.section_id === section.id) || [];
    return acc;
  }, {} as Record<string, GuidePage[]>);

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-muted/10 flex flex-col">
        <div className="p-6 border-b">
          <Link to="/" className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
            <Home className="h-5 w-5" />
            <span className="font-semibold">Back to Dashboard</span>
          </Link>
        </div>
        
        <ScrollArea className="flex-1 px-4">
          <div className="py-4 space-y-6">
            {sections?.map((section) => (
              <div key={section.id}>
                <h3 className="mb-2 px-2 text-sm font-semibold text-foreground/70 uppercase tracking-wide">
                  {section.title}
                </h3>
                <div className="space-y-1">
                  {groupedPages?.[section.id]?.map((page) => (
                    <Link
                      key={page.id}
                      to={`/guide/${section.slug}/${page.slug}`}
                      className={`flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                        currentPage?.id === page.id
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <ChevronRight className="h-4 w-4" />
                      {page.title}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-8 py-12">
          {currentPage ? (
            <>
              <div className="mb-8">
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                  <BookOpen className="h-4 w-4" />
                  <span>{currentSection?.title}</span>
                  <ChevronRight className="h-3 w-3" />
                  <span className="text-foreground">{currentPage.title}</span>
                </div>
                <h1 className="text-4xl font-bold mb-4">{currentPage.title}</h1>
                {currentPage.video_url && (
                  <Button onClick={() => setVideoUrl(currentPage.video_url)}>
                    Watch Video Guide
                  </Button>
                )}
              </div>

              <Separator className="my-8" />

              <div className="prose prose-slate dark:prose-invert max-w-none">
                <ReactMarkdown rehypePlugins={[rehypeRaw]} remarkPlugins={[remarkGfm]}>
                  {currentPage.content}
                </ReactMarkdown>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-2xl font-bold mb-2">Welcome to the Guide</h2>
              <p className="text-muted-foreground">
                Select a page from the sidebar to get started
              </p>
            </div>
          )}
        </div>
      </main>

      <VideoGuideModal
        open={!!videoUrl}
        onOpenChange={(open) => !open && setVideoUrl(null)}
        videoUrl={videoUrl || undefined}
      />
    </div>
  );
}
