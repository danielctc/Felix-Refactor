import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Mail, Save, Eye, Code } from "lucide-react";

interface EmailTemplate {
  id: string;
  template_key: string;
  name: string;
  subject: string;
  body_text: string;
  body_html: string | null;
  variables: string[];
  is_active: boolean;
}

export function EmailTemplateManager() {
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [editedTemplate, setEditedTemplate] = useState<Partial<EmailTemplate>>({});
  const queryClient = useQueryClient();

  const { data: templates, isLoading } = useQuery({
    queryKey: ['email-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .order('name');
      if (error) throw error;
      return data as EmailTemplate[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (template: Partial<EmailTemplate>) => {
      if (!selectedTemplate?.id) throw new Error('No template selected');
      const { error } = await supabase
        .from('email_templates')
        .update(template)
        .eq('id', selectedTemplate.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-templates'] });
      toast.success('Template updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update template: ${error.message}`);
    }
  });

  const handleSave = () => {
    updateMutation.mutate(editedTemplate);
  };

  const handleTemplateSelect = (template: EmailTemplate) => {
    setSelectedTemplate(template);
    setEditedTemplate(template);
  };

  const getPreviewHtml = () => {
    if (!editedTemplate.body_html) return '';
    
    // Replace variables with example values
    let html = editedTemplate.body_html;
    if (editedTemplate.variables) {
      editedTemplate.variables.forEach(variable => {
        const regex = new RegExp(`{{${variable}}}`, 'g');
        html = html.replace(regex, `[${variable}]`);
      });
    }
    return html;
  };

  if (isLoading) {
    return <div className="p-8">Loading templates...</div>;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Email Templates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {templates?.map((template) => (
              <div
                key={template.id}
                onClick={() => handleTemplateSelect(template)}
                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                  selectedTemplate?.id === template.id
                    ? 'bg-primary/10 border-primary'
                    : 'hover:bg-accent'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">{template.name}</span>
                  {template.is_active && (
                    <Badge variant="outline" className="text-xs">Active</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {template.template_key}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        {selectedTemplate ? (
          <Card>
            <CardHeader>
              <CardTitle>Edit Template: {selectedTemplate.name}</CardTitle>
              <div className="flex flex-wrap gap-2 mt-2">
                {selectedTemplate.variables.map((variable) => (
                  <Badge key={variable} variant="secondary">
                    {`{{${variable}}}`}
                  </Badge>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="edit" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="edit">
                    <Code className="w-4 h-4 mr-2" />
                    Edit
                  </TabsTrigger>
                  <TabsTrigger value="preview">
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="edit" className="space-y-4">
                  <div>
                    <Label>Subject</Label>
                    <Input
                      value={editedTemplate.subject || ''}
                      onChange={(e) =>
                        setEditedTemplate({ ...editedTemplate, subject: e.target.value })
                      }
                      placeholder="Email subject"
                    />
                  </div>

                  <div>
                    <Label>Plain Text Body</Label>
                    <Textarea
                      value={editedTemplate.body_text || ''}
                      onChange={(e) =>
                        setEditedTemplate({ ...editedTemplate, body_text: e.target.value })
                      }
                      placeholder="Plain text version"
                      rows={6}
                    />
                  </div>

                  <div>
                    <Label>HTML Body</Label>
                    <Textarea
                      value={editedTemplate.body_html || ''}
                      onChange={(e) =>
                        setEditedTemplate({ ...editedTemplate, body_html: e.target.value })
                      }
                      placeholder="HTML version (optional)"
                      rows={12}
                      className="font-mono text-sm"
                    />
                  </div>

                  <Button onClick={handleSave} disabled={updateMutation.isPending}>
                    <Save className="w-4 h-4 mr-2" />
                    {updateMutation.isPending ? 'Saving...' : 'Save Template'}
                  </Button>
                </TabsContent>

                <TabsContent value="preview">
                  <div className="border rounded-lg p-6 bg-background">
                    <div className="mb-4 pb-4 border-b">
                      <p className="text-sm text-muted-foreground">Subject:</p>
                      <p className="font-medium">{editedTemplate.subject}</p>
                    </div>
                    <div
                      dangerouslySetInnerHTML={{ __html: getPreviewHtml() }}
                      className="prose prose-sm max-w-none"
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-12 text-center text-muted-foreground">
              Select a template to edit
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
