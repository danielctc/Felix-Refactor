import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Sparkles, Code, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EmailComposerProps {
  initialSubject?: string;
  initialBody?: string;
  context?: {
    reportTitle?: string;
    userName?: string;
    reportUrl?: string;
  };
  onSend?: (subject: string, body: string, html: string) => void;
}

export const EmailComposer = ({ 
  initialSubject = '', 
  initialBody = '', 
  context,
  onSend 
}: EmailComposerProps) => {
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [html, setHtml] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'edit' | 'preview'>('edit');
  const { toast } = useToast();

  const composeWithAI = async (mode: 'generate' | 'improve' | 'htmlify') => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('compose-email', {
        body: {
          mode,
          prompt: mode === 'generate' ? prompt : undefined,
          existingContent: mode !== 'generate' ? `${subject}\n\n${body}` : undefined,
          context
        }
      });

      if (error) throw error;

      if (mode === 'htmlify') {
        setHtml(data.html);
        toast({
          title: 'HTML Generated',
          description: 'Your email has been converted to HTML',
        });
      } else {
        setSubject(data.subject);
        setBody(data.body);
        setPrompt('');
        toast({
          title: 'Email Generated',
          description: 'AI has generated your email content',
        });
      }
    } catch (error: any) {
      console.error('Email composition error:', error);
      toast({
        title: 'Composition Failed',
        description: error.message || 'Failed to generate email',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSend = () => {
    if (!subject || !body) {
      toast({
        title: 'Missing Content',
        description: 'Please provide both subject and body',
        variant: 'destructive',
      });
      return;
    }
    onSend?.(subject, body, html);
  };

  return (
    <div className="space-y-4">
      <Tabs value={view} onValueChange={(v) => setView(v as any)}>
        <TabsList className="grid w-full grid-cols-2">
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
          {/* AI Generation */}
          <div className="space-y-2">
            <Label>Generate with AI</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Describe the email you want to create..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && prompt) {
                    e.preventDefault();
                    composeWithAI('generate');
                  }
                }}
              />
              <Button
                onClick={() => composeWithAI('generate')}
                disabled={loading || !prompt}
                size="icon"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="subject">Subject</Label>
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Email subject line"
            />
          </div>

          {/* Body */}
          <div className="space-y-2">
            <Label htmlFor="body">Body</Label>
            <Textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Email content..."
              rows={10}
            />
          </div>

          {/* AI Actions */}
          {body && (
            <div className="flex gap-2">
              <Button
                onClick={() => composeWithAI('improve')}
                disabled={loading}
                variant="outline"
                size="sm"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                Improve with AI
              </Button>
              <Button
                onClick={() => composeWithAI('htmlify')}
                disabled={loading}
                variant="outline"
                size="sm"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Code className="w-4 h-4 mr-2" />
                )}
                Convert to HTML
              </Button>
            </div>
          )}

          {/* HTML Editor */}
          {html && (
            <div className="space-y-2">
              <Label htmlFor="html">HTML (optional)</Label>
              <Textarea
                id="html"
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                placeholder="Paste or edit HTML here..."
                rows={10}
                className="font-mono text-sm"
              />
            </div>
          )}
        </TabsContent>

        <TabsContent value="preview" className="min-h-[400px]">
          <div className="border rounded-lg p-6 bg-background">
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Subject:</p>
                <h3 className="text-lg font-semibold">{subject || 'No subject'}</h3>
              </div>
              <div className="border-t pt-4">
                {html ? (
                  <div dangerouslySetInnerHTML={{ __html: html }} />
                ) : (
                  <div className="whitespace-pre-wrap">{body || 'No content'}</div>
                )}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {onSend && (
        <Button onClick={handleSend} className="w-full" disabled={loading}>
          Send Email
        </Button>
      )}
    </div>
  );
};
