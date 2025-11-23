import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Settings, Save, Mail } from "lucide-react";

interface EmailSettings {
  id: string;
  sender_email: string;
  sender_name: string;
  is_active: boolean;
}

export function EmailSettingsManager() {
  const [senderEmail, setSenderEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['email-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .eq('is_active', true)
        .single();
      if (error) throw error;
      return data as EmailSettings;
    }
  });

  useEffect(() => {
    if (settings) {
      setSenderEmail(settings.sender_email);
      setSenderName(settings.sender_name);
    }
  }, [settings]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!settings?.id) throw new Error('No settings found');
      const { error } = await supabase
        .from('email_settings')
        .update({
          sender_email: senderEmail,
          sender_name: senderName
        })
        .eq('id', settings.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-settings'] });
      toast.success('Email settings updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    }
  });

  const handleSave = () => {
    if (!senderEmail || !senderName) {
      toast.error('Please fill in all fields');
      return;
    }
    updateMutation.mutate();
  };

  if (isLoading) {
    return <div className="p-8">Loading settings...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Email Settings
          </CardTitle>
          <CardDescription>
            Configure the sender information for outgoing email notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="sender-email">Sender Email Address</Label>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <Input
                id="sender-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="notifications@yourdomain.com"
                className="flex-1"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              This email must be verified in your Resend account
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sender-name">Sender Name</Label>
            <Input
              id="sender-name"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Your Company Name"
            />
            <p className="text-xs text-muted-foreground">
              The display name that appears in the "From" field
            </p>
          </div>

          <div className="pt-4">
            <Button 
              onClick={handleSave} 
              disabled={updateMutation.isPending}
              className="w-full sm:w-auto"
            >
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>

          <div className="mt-6 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-medium mb-2">Current Configuration</h4>
            <div className="text-sm space-y-1 text-muted-foreground">
              <p>From: {senderName} &lt;{senderEmail}&gt;</p>
              <p className="text-xs mt-2">
                Note: You can change this when moving to production
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
