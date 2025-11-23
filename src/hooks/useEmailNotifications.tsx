import { supabase } from '@/integrations/supabase/client';

interface SendEmailParams {
  templateKey: string;
  recipientEmail: string;
  variables: Record<string, string>;
}

export const useEmailNotifications = () => {
  const sendEmail = async ({ templateKey, recipientEmail, variables }: SendEmailParams) => {
    try {
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          templateKey,
          recipientEmail,
          variables
        }
      });

      if (error) {
        console.error('Failed to send email:', error);
        return { success: false, error };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error invoking send-email function:', error);
      return { success: false, error };
    }
  };

  return { sendEmail };
};
