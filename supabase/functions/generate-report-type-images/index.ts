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
    const freepikApiKey = Deno.env.get("FREEPIK_API_KEY")!;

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
    console.log(`Using Freepik API key: ${freepikApiKey?.substring(0, 10)}...`);

    // Generate image using Freepik AI
    const response = await fetch("https://api.freepik.com/v1/ai/mystic", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "x-freepik-api-key": freepikApiKey,
      },
      body: JSON.stringify({
        prompt: config.prompt,
        aspect_ratio: "widescreen_16_9",
      }),
    });
    
    console.log(`Freepik API response status: ${response.status}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Freepik API error: ${response.status} - ${errorText}`);
      throw new Error(`Freepik API error: ${response.statusText}`);
    }

    const taskData = await response.json() as {
      task_id?: string;
      status?: string;
      generated?: string[];
      data?: {
        task_id?: string;
        status?: string;
      };
    };
    
    console.log('Freepik API response:', JSON.stringify(taskData, null, 2));

    // Poll for completion (Freepik is async)
    const taskId = taskData.task_id;
    if (!taskId) {
      throw new Error("No task ID returned");
    }

    let imageUrl: string | null = null;
    let attempts = 0;
    const maxAttempts = 30; // 30 seconds max wait

    while (attempts < maxAttempts && !imageUrl) {
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      
      const statusResponse = await fetch(
        `https://api.freepik.com/v1/ai/mystic/${taskId}`,
        {
          headers: {
            "Accept": "application/json",
            "x-freepik-api-key": freepikApiKey,
          },
        }
      );

      if (statusResponse.ok) {
        const statusData = await statusResponse.json() as {
          data?: {
            status?: string;
            generated?: string[];
          };
        };

        console.log(`Attempt ${attempts + 1}: Status = ${statusData.data?.status}`);

        if (statusData.data?.status === "COMPLETED" && statusData.data?.generated?.[0]) {
          imageUrl = statusData.data.generated[0];
          break;
        } else if (statusData.data?.status === "FAILED") {
          throw new Error("Image generation failed");
        }
      }

      attempts++;
    }

    if (!imageUrl) {
      throw new Error("Image generation timed out");
    }

    console.log(`Image generated: ${imageUrl}`);

    // Download image from URL
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      throw new Error("Failed to download generated image");
    }
    
    const imageBuffer = new Uint8Array(await imageResponse.arrayBuffer());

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
