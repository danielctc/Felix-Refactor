import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import {
  PDFDocument,
  StandardFonts,
  rgb,
} from "https://esm.sh/pdf-lib@1.17.1?target=deno";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const requestSchema = z.object({
  slug: z.string().min(1).max(128),
});

type DashboardRecord = {
  slug: string;
  updated_at: string | null;
  c1_response: unknown;
};

type ReportSummary = {
  title: string | null;
  summary: string | null;
  sentimentScore: number | null;
};

const extractSummary = (response: unknown): ReportSummary => {
  if (!response || typeof response !== "object") {
    return { title: null, summary: null, sentimentScore: null };
  }

  const record = response as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title : null;
  const summary = typeof record.summary === "string" ? record.summary : null;
  const sentimentScore = (() => {
    const sentiment = record.sentiment;
    if (!sentiment || typeof sentiment !== "object") return null;
    const score = (sentiment as Record<string, unknown>).score;
    return typeof score === "number" ? score : null;
  })();

  return { title, summary, sentimentScore };
};

const ensureBucket = async (supabase: ReturnType<typeof createClient>, bucket: string) => {
  const { data: buckets } = await supabase.storage.listBuckets();
  if (buckets?.some((entry) => entry.name === bucket)) {
    return;
  }

  await supabase.storage.createBucket(bucket, {
    public: false,
    fileSizeLimit: 52428800,
    allowedMimeTypes: ["application/pdf"],
  });
};

const createPdf = async (
  slug: string,
  record: ReportSummary,
  updatedAt: string | null,
): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4 portrait
  const { width, height } = page.getSize();
  const margin = 48;

  const baseFont = await doc.embedFont(StandardFonts.Helvetica);
  const headingFont = await doc.embedFont(StandardFonts.HelveticaBold);

  const drawWrappedText = (
    text: string,
    options: { x: number; y: number; fontSize: number; lineHeight: number; maxWidth: number; color?: ReturnType<typeof rgb> },
  ) => {
    const words = text.split(/\s+/g);
    let line = "";
    let y = options.y;
    const color = options.color ?? rgb(0.15, 0.17, 0.2);

    for (const word of words) {
      const testLine = line.length > 0 ? `${line} ${word}` : word;
      const textWidth = baseFont.widthOfTextAtSize(testLine, options.fontSize);
      if (textWidth > options.maxWidth && line.length > 0) {
        page.drawText(line, {
          x: options.x,
          y,
          size: options.fontSize,
          font: baseFont,
          color,
        });
        y -= options.lineHeight;
        line = word;
      } else {
        line = testLine;
      }
    }

    if (line.length > 0) {
      page.drawText(line, {
        x: options.x,
        y,
        size: options.fontSize,
        font: baseFont,
        color,
      });
    }

    return y - options.lineHeight;
  };

  // Header background
  page.drawRectangle({
    x: 0,
    y: height - 140,
    width,
    height: 140,
    color: rgb(0.91, 0.94, 0.98),
  });

  page.drawText("Canvas Lens", {
    x: margin,
    y: height - margin,
    size: 20,
    font: headingFont,
    color: rgb(0.09, 0.21, 0.46),
  });

  page.drawText("Universal report export", {
    x: margin,
    y: height - margin - 28,
    size: 14,
    font: baseFont,
    color: rgb(0.29, 0.34, 0.39),
  });

  page.drawText(`Slug: ${slug}`, {
    x: margin,
    y: height - margin - 52,
    size: 12,
    font: baseFont,
    color: rgb(0.22, 0.27, 0.33),
  });

  if (updatedAt) {
    page.drawText(`Updated: ${updatedAt}`, {
      x: margin,
      y: height - margin - 70,
      size: 11,
      font: baseFont,
      color: rgb(0.22, 0.27, 0.33),
    });
  }

  let cursorY = height - 180;

  if (record.title) {
    page.drawText(record.title, {
      x: margin,
      y: cursorY,
      size: 18,
      font: headingFont,
      color: rgb(0.09, 0.15, 0.24),
    });
    cursorY -= 32;
  }

  if (record.summary) {
    cursorY = drawWrappedText(record.summary, {
      x: margin,
      y: cursorY,
      fontSize: 12,
      lineHeight: 16,
      maxWidth: width - margin * 2,
    });
    cursorY -= 24;
  }

  if (record.sentimentScore !== null) {
    page.drawText(`Sentiment score: ${(record.sentimentScore * 100).toFixed(1)}%`, {
      x: margin,
      y: cursorY,
      size: 12,
      font: baseFont,
      color: rgb(0.16, 0.45, 0.32),
    });
    cursorY -= 24;
  }

  const footer = `Generated ${new Date().toISOString()} via Canvas Lens`;
  page.drawText(footer, {
    x: margin,
    y: margin,
    size: 10,
    font: baseFont,
    color: rgb(0.45, 0.49, 0.56),
  });

  return doc.save();
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let payload: z.infer<typeof requestSchema>;
  try {
    const body = await req.json();
    payload = requestSchema.parse(body);
  } catch (error) {
    const message = error instanceof z.ZodError ? "Invalid request payload" : "Invalid JSON body";
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server configuration error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);

  const { data: dashboard, error: dashboardError } = await supabase
    .from("dashboard")
    .select("slug, updated_at, c1_response")
    .eq("slug", payload.slug)
    .maybeSingle<DashboardRecord>();

  if (dashboardError) {
    return new Response(JSON.stringify({ error: dashboardError.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (!dashboard) {
    return new Response(JSON.stringify({ error: "Dashboard not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const summary = extractSummary(dashboard.c1_response);
    const pdfBytes = await createPdf(payload.slug, summary, dashboard.updated_at);

    const bucketName = Deno.env.get("REPORT_EXPORT_BUCKET") ?? "report-exports";
    const fileName = `${payload.slug}-${Date.now()}.pdf`;
    const storagePath = `${payload.slug}/${fileName}`;

    await ensureBucket(supabase, bucketName);

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(storagePath, pdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      throw uploadError;
    }

    const expiresIn = Number(Deno.env.get("REPORT_EXPORT_URL_TTL_SECONDS") ?? 60 * 10);

    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(storagePath, expiresIn);

    if (signedUrlError || !signedUrlData) {
      throw signedUrlError ?? new Error("Unable to create signed URL");
    }

    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    return new Response(
      JSON.stringify({
        signed_url: signedUrlData.signedUrl,
        expires_at: expiresAt,
        storage_path: storagePath,
        bucket: bucketName,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    console.error("Failed to export PDF", error);
    const message = error instanceof Error ? error.message : "Failed to export report";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
