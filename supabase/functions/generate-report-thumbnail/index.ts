const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json() as { reportId: string; category?: string; title?: string };
    const { reportId, category, title } = body;

    if (!reportId) {
      throw new Error("Report ID is required");
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    // Category-specific prompts
    const categoryPrompts: Record<string, string> = {
      'markets-finance': 'Modern financial charts and graphs with blue and cyan tones, professional data visualization, clean geometric shapes',
      'companies-products': 'Abstract tech product imagery with green and emerald gradient, innovation and growth theme',
      'history-society': 'Classical architecture and society imagery with purple and pink gradient, historical documents and timelines',
      'healthcare': 'Medical and healthcare imagery with red and rose tones, scientific diagrams and molecules',
      'compliance-regulatory': 'Legal and regulatory imagery with orange and amber tones, documents and scales of justice',
      'science-technology': 'Advanced technology visualization with neural networks, AI circuits, data streams, holographic interfaces, deep blue and electric cyan tones, futuristic digital architecture, quantum computing aesthetic, glowing tech elements, 3D geometric patterns, particle effects',
      'miscellaneous': 'Abstract data visualization with gray tones, geometric patterns and information graphics',
    };

    const prompt = categoryPrompts[category || 'miscellaneous'] || categoryPrompts['miscellaneous'];
    const fullPrompt = `${prompt}. Ultra high resolution, professional report cover image for: ${title || 'Research Report'}. Modern, clean, minimalist design. 16:9 aspect ratio.`;

    console.log('Generating image with prompt:', fullPrompt);

    // Generate image with Lovable AI
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image',
        messages: [
          {
            role: 'user',
            content: fullPrompt
          }
        ],
        modalities: ['image', 'text']
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      throw new Error(`Image generation failed: ${response.status}`);
    }

    const aiData = await response.json() as any;
    const imageUrl = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      throw new Error('No image generated');
    }

    console.log('Image generated successfully');

    // Convert base64 to blob and upload to Supabase storage
    const base64Data = imageUrl.split(',')[1];
    const imageBuffer = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
    
    const fileName = `report-thumbnails/${reportId}.png`;
    const { error: uploadError } = await supabase.storage
      .from('app-assets')
      .upload(fileName, imageBuffer, {
        contentType: 'image/png',
        upsert: true
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw uploadError;
    }

    // Get public URL
    const { data: publicUrlData } = supabase.storage
      .from('app-assets')
      .getPublicUrl(fileName);

    const thumbnailUrl = publicUrlData.publicUrl;

    // Update report with thumbnail URL
    const { error: updateError } = await supabase
      .from('research_reports')
      .update({ thumbnail_url: thumbnailUrl })
      .eq('id', reportId);

    if (updateError) {
      throw updateError;
    }

    console.log('Thumbnail URL updated successfully');

    return new Response(JSON.stringify({ 
      success: true,
      thumbnailUrl 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error generating thumbnail:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
