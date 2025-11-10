import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ImagePromptConfig {
  prompt: string;
  style: string;
}

const IMAGE_PROMPTS: Record<string, ImagePromptConfig> = {
  technology: {
    prompt: "Modern abstract tech visualization with circuit boards, microchips, and flowing data streams in electric blue and cyan colors. Clean, professional, futuristic style with geometric patterns. High quality digital art, 16:9 aspect ratio.",
    style: "tech",
  },
  practice: {
    prompt: "Vibrant abstract representation of team collaboration and agile methodology with warm orange and yellow tones. Dynamic flowing shapes suggesting movement and progress. Professional digital art, energetic and modern, 16:9 aspect ratio.",
    style: "collaboration",
  },
  comparison: {
    prompt: "Abstract visualization of comparison and balance with purple and magenta gradients. Split composition showing symmetry and analysis. Clean geometric shapes, professional and elegant style, 16:9 aspect ratio.",
    style: "analytical",
  },
  vendor: {
    prompt: "Professional business landscape with modern corporate buildings and green sustainable elements. Clean geometric architecture with teal and green color palette. Professional digital art, corporate style, 16:9 aspect ratio.",
    style: "corporate",
  },
  "practice-agile": {
    prompt: "Dynamic agile sprint visualization with orange and yellow energy. Abstract representations of teams, sprints, and iterative cycles. Modern professional style with flowing shapes, 16:9 aspect ratio.",
    style: "agile",
  },
  "practice-devops": {
    prompt: "DevOps pipeline visualization with automation gears, CI/CD flows in orange tones. Technical yet accessible, showing continuous integration concept. Modern professional digital art, 16:9 aspect ratio.",
    style: "automation",
  },
  "practice-security": {
    prompt: "Security and compliance visualization with shields, locks, and protective elements in orange and red tones. Professional, trustworthy, modern digital art style, 16:9 aspect ratio.",
    style: "security",
  },
  "practice-cloud": {
    prompt: "Cloud infrastructure visualization with abstract cloud shapes, server networks in orange and blue tones. Modern professional digital art showing scalability, 16:9 aspect ratio.",
    style: "cloud",
  },
  "practice-data": {
    prompt: "Data analytics visualization with flowing data streams, charts, and insights in orange and purple tones. Modern abstract professional style, 16:9 aspect ratio.",
    style: "analytics",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.json() as { reportType: string };
    const { reportType } = body;

    if (!reportType || !IMAGE_PROMPTS[reportType]) {
      return new Response(
        JSON.stringify({ error: "Invalid report type" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const config = IMAGE_PROMPTS[reportType];

    console.log(`Generating image for ${reportType}...`);
    console.log(`Using Lovable API key: ${lovableApiKey?.substring(0, 10)}...`);

    // Generate image using Lovable AI
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [
          {
            role: "user",
            content: config.prompt,
          },
        ],
        modalities: ["image", "text"],
      }),
    });
    
    console.log(`AI API response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`AI API error: ${response.status} - ${errorText}`);
      throw new Error(`AI API error: ${response.statusText}`);
    }

    const aiData = await response.json() as {
      choices?: Array<{
        message?: {
          images?: Array<{
            image_url?: {
              url?: string;
            };
          }>;
        };
      }>;
    };
    const imageUrl = aiData.choices?.[0]?.message?.images?.[0]?.image_url?.url;

    if (!imageUrl) {
      throw new Error("No image generated");
    }

    console.log(`Image generated for ${reportType}`);

    // Convert base64 to blob
    const base64Data = imageUrl.split(",")[1];
    const imageBuffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0));

    // Upload to Supabase Storage
    const fileName = `report-types/${reportType}-${Date.now()}.png`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("app-assets")
      .upload(fileName, imageBuffer, {
        contentType: "image/png",
        upsert: true,
      });

    if (uploadError) {
      throw uploadError;
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from("app-assets")
      .getPublicUrl(fileName);

    console.log(`Image uploaded to: ${publicUrl}`);

    // Update database
    const { error: dbError } = await supabase
      .from("report_type_assets")
      .update({
        image_url: publicUrl,
        updated_at: new Date().toISOString(),
      })
      .eq("report_type", reportType);

    if (dbError) {
      throw dbError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        reportType,
        imageUrl: publicUrl,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
