const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ComposeRequest {
  mode: 'generate' | 'improve' | 'htmlify';
  prompt?: string;
  existingContent?: string;
  context?: {
    reportTitle?: string;
    userName?: string;
    reportUrl?: string;
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as ComposeRequest;
    const { mode, prompt, existingContent, context } = body;
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    let systemPrompt = '';
    let userPrompt = '';

    if (mode === 'generate') {
      systemPrompt = `You are an expert email copywriter. Generate professional, engaging email content.
Include a compelling subject line and well-structured body text.
Format your response as JSON with "subject" and "body" fields.`;
      
      userPrompt = `Generate an email about: ${prompt}

${context?.reportTitle ? `Report title: ${context.reportTitle}` : ''}
${context?.userName ? `Recipient name: ${context.userName}` : ''}
${context?.reportUrl ? `Report URL: ${context.reportUrl}` : ''}`;
    } else if (mode === 'improve') {
      systemPrompt = `You are an expert email editor. Improve the given email content to be more professional, engaging, and effective.
Maintain the core message but enhance clarity, tone, and impact.
Format your response as JSON with "subject" and "body" fields.`;
      
      userPrompt = `Improve this email:\n\n${existingContent}\n\nSuggestions: ${prompt || 'Make it more professional and engaging'}`;
    } else if (mode === 'htmlify') {
      systemPrompt = `You are an expert at converting plain text emails to beautiful HTML emails.
Create responsive, professional HTML with inline CSS. Use modern email-safe styling.
Include proper typography, spacing, and a clean layout.
Return ONLY the HTML body content (not full <html> document).`;
      
      userPrompt = `Convert this email to beautiful HTML:\n\n${existingContent}`;
    }

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        tools: mode !== 'htmlify' ? [{
          type: 'function',
          function: {
            name: 'format_email',
            description: 'Format email with subject and body',
            parameters: {
              type: 'object',
              properties: {
                subject: { type: 'string', description: 'Email subject line' },
                body: { type: 'string', description: 'Email body content' }
              },
              required: ['subject', 'body'],
              additionalProperties: false
            }
          }
        }] : undefined,
        tool_choice: mode !== 'htmlify' ? { 
          type: 'function', 
          function: { name: 'format_email' } 
        } : undefined,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits required. Please add credits to your workspace.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json() as any;
    
    if (mode === 'htmlify') {
      const htmlContent = data.choices?.[0]?.message?.content || '';
      return new Response(
        JSON.stringify({ html: htmlContent }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) {
      throw new Error('No tool call in response');
    }

    const result = JSON.parse(toolCall.function.arguments);
    
    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('[compose-email] Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
