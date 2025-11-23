import { EmailComposer } from './EmailComposer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export const EmailTestPage = () => {
  const { toast } = useToast();

  const handleSend = (subject: string, body: string, html: string) => {
    console.log('Email to send:', { subject, body, html });
    toast({
      title: 'Email Preview',
      description: 'Check console for email content. Connect to Resend to actually send.',
    });
  };

  return (
    <div className="container max-w-4xl py-8">
      <Card>
        <CardHeader>
          <CardTitle>Email Composer</CardTitle>
          <CardDescription>
            Use AI to generate, improve, and convert emails to HTML. Paste HTML directly or let AI create it.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmailComposer
            context={{
              reportTitle: 'Q4 Analytics Report',
              userName: 'John Doe',
              reportUrl: 'https://example.com/report/123',
            }}
            onSend={handleSend}
          />
        </CardContent>
      </Card>
    </div>
  );
};
