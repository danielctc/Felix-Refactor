import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

interface ReportContentEditorProps {
  content: any;
  onChange: (content: any) => void;
}

export function ReportContentEditor({ content, onChange }: ReportContentEditorProps) {
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [sections, setSections] = useState<Array<{ title: string; body: string }>>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  // Parse content on mount and when content changes
  useEffect(() => {
    try {
      if (!content) {
        setParseError("No content available to edit");
        return;
      }

      // Extract hero information
      if (content.hero) {
        setHeroTitle(content.hero.title || "");
        setHeroSubtitle(content.hero.subtitle || "");
      }

      // Extract sections
      if (content.sections && Array.isArray(content.sections)) {
        const extractedSections = content.sections.map((section: any) => ({
          title: section.title || "",
          body: section.body || section.content || "",
        }));
        setSections(extractedSections);
      }

      setParseError(null);
    } catch (error) {
      setParseError("Failed to parse report content structure");
      console.error("Content parse error:", error);
    }
  }, [content]);

  const handleHeroChange = (field: "title" | "subtitle", value: string) => {
    if (field === "title") setHeroTitle(value);
    else setHeroSubtitle(value);

    const updatedContent = {
      ...content,
      hero: {
        ...content.hero,
        [field]: value,
      },
    };
    onChange(updatedContent);
  };

  const handleSectionChange = (index: number, field: "title" | "body", value: string) => {
    const updatedSections = [...sections];
    updatedSections[index] = {
      ...updatedSections[index],
      [field]: value,
    };
    setSections(updatedSections);

    const updatedContent = {
      ...content,
      sections: content.sections.map((section: any, idx: number) => {
        if (idx === index) {
          return {
            ...section,
            title: updatedSections[index].title,
            body: updatedSections[index].body,
            content: updatedSections[index].body,
          };
        }
        return section;
      }),
    };
    onChange(updatedContent);
  };

  if (parseError) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{parseError}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Edit report content below. Changes will be saved to the report structure.
        </AlertDescription>
      </Alert>

      {/* Hero Section */}
      <div className="space-y-4 p-4 border rounded-lg">
        <h3 className="font-semibold text-lg">Hero Section</h3>
        
        <div className="space-y-2">
          <Label htmlFor="hero-title">Title</Label>
          <Input
            id="hero-title"
            value={heroTitle}
            onChange={(e: any) => handleHeroChange("title", e.target.value)}
            placeholder="Report title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="hero-subtitle">Subtitle</Label>
          <Textarea
            id="hero-subtitle"
            value={heroSubtitle}
            onChange={(e: any) => handleHeroChange("subtitle", e.target.value)}
            placeholder="Report subtitle"
            rows={3}
          />
        </div>
      </div>

      {/* Sections */}
      {sections.map((section, index) => (
        <div key={index} className="space-y-4 p-4 border rounded-lg">
          <h3 className="font-semibold text-lg">Section {index + 1}</h3>
          
          <div className="space-y-2">
            <Label htmlFor={`section-title-${index}`}>Heading</Label>
            <Input
              id={`section-title-${index}`}
              value={section.title}
              onChange={(e: any) => handleSectionChange(index, "title", e.target.value)}
              placeholder="Section heading"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`section-body-${index}`}>Content</Label>
            <Textarea
              id={`section-body-${index}`}
              value={section.body}
              onChange={(e: any) => handleSectionChange(index, "body", e.target.value)}
              placeholder="Section content"
              rows={6}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
