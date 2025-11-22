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

    const body = await req.json() as { reportId?: string };
    const { reportId } = body;

    if (!reportId) {
      throw new Error("Report ID is required");
    }

    console.log(`Processing charts for report ${reportId}`);

    // Fetch the report
    const { data: report, error: fetchError } = await supabase
      .from("research_reports")
      .select("output_data")
      .eq("id", reportId)
      .single();

    if (fetchError || !report) {
      throw new Error(`Failed to fetch report: ${fetchError?.message}`);
    }

    const markdown = report.output_data?.output?.content || "";
    
    if (!markdown) {
      console.log("No markdown content found, skipping chart processing");
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No content to process" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Extract metrics from markdown
    const chartData = extractMetricsFromMarkdown(markdown);

    if (!chartData || chartData.length === 0) {
      console.log("No extractable metrics found");
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No metrics found for charts" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Store chart data
    const { error: updateError } = await supabase
      .from("research_reports")
      .update({
        output_data: {
          ...report.output_data,
          chart_data: chartData
        },
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportId);

    if (updateError) {
      throw new Error(`Failed to update report with chart data: ${updateError.message}`);
    }

    console.log(`Successfully processed ${chartData.length} chart(s) for report ${reportId}`);

    return new Response(JSON.stringify({ 
      success: true, 
      chartsProcessed: chartData.length,
      message: "Charts processed successfully" 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error processing report charts:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function extractMetricsFromMarkdown(markdown: string): any[] {
  const charts: any[] = [];
  console.log("Starting chart extraction from markdown length:", markdown.length);

  // Pattern 1: Firm counts - "5,862 firms in 2024" or "3,713 firms in 2023"
  const firmData: Map<string, number> = new Map();
  const firmRegex = /(\d{1,3}(?:,\d{3})*)\s+firms?\s+(?:in|identified in|within)\s+(\d{4})/gi;
  let match;
  while ((match = firmRegex.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (!firmData.has(year) || firmData.get(year)! < count) {
      firmData.set(year, count);
    }
  }
  
  if (firmData.size >= 2) {
    const data = Array.from(firmData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'AI Firm Growth',
      dataKey: 'value',
      xAxisKey: 'label',
      data
    });
    console.log("Added firm growth chart with", data.length, "data points");
  }

  // Pattern 2: Employment - "86,139 in 2024" or "64,539 employees in 2023"
  const empData: Map<string, number> = new Map();
  const empRegex = /(\d{1,3}(?:,\d{3})*)\s+(?:employees?|in\s+(?:AI|employment))\s+in\s+(\d{4})|in\s+(\d{4})[^0-9]{0,50}?(\d{1,3}(?:,\d{3})*)\s+(?:employees?)/gi;
  while ((match = empRegex.exec(markdown)) !== null) {
    let count, year;
    if (match[1] && match[2]) {
      count = parseInt(match[1].replace(/,/g, ''));
      year = match[2];
    } else if (match[3] && match[4]) {
      year = match[3];
      count = parseInt(match[4].replace(/,/g, ''));
    }
    if (year && count && count > 1000) {
      if (!empData.has(year) || empData.get(year)! < count) {
        empData.set(year, count);
      }
    }
  }
  
  if (empData.size >= 2) {
    const data = Array.from(empData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'AI Employment Growth',
      dataKey: 'value',
      xAxisKey: 'label',
      data
    });
    console.log("Added employment chart with", data.length, "data points");
  }

  // Pattern 3: GDP projections - "£79.3 billion by 2035"
  const gdpData: Map<string, number> = new Map();
  const gdpRegex = /£(\d+(?:\.\d+)?)\s*billion[^0-9]{0,50}?(?:by|in)\s+(\d{4})|(?:by|in)\s+(\d{4})[^0-9£]{0,50}?£(\d+(?:\.\d+)?)\s*billion/gi;
  while ((match = gdpRegex.exec(markdown)) !== null) {
    let value, year;
    if (match[1] && match[2]) {
      value = parseFloat(match[1]);
      year = match[2];
    } else if (match[3] && match[4]) {
      year = match[3];
      value = parseFloat(match[4]);
    }
    if (year && value) {
      gdpData.set(year, value);
    }
  }
  
  if (gdpData.size >= 2) {
    const data = Array.from(gdpData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'Projected GDP Impact (£ Billion)',
      dataKey: 'value',
      xAxisKey: 'label',
      data
    });
    console.log("Added GDP chart with", data.length, "data points");
  }

  // Pattern 4: Regional percentages - "75% of ... in London"
  const regData: Array<{region: string, percentage: number}> = [];
  const regRegex = /(\d{1,2})%\s+(?:of|in|account for|concentrated in)\s+([^.]{10,60}?)(?:\.|,|\s+regions?|\s+still)/gi;
  while ((match = regRegex.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    let region = match[2].trim();
    // Clean up region name
    region = region.replace(/\s+the\s+/gi, ' ').replace(/\s+registered office locations/gi, '').trim();
    if (percentage > 5 && percentage <= 100 && region.length < 50) {
      regData.push({ region: region.substring(0, 40), percentage });
    }
  }
  
  if (regData.length >= 2) {
    charts.push({
      type: 'bar',
      title: 'Regional Distribution (%)',
      dataKey: 'percentage',
      xAxisKey: 'region',
      layout: 'vertical',
      data: regData.slice(0, 4)
    });
    console.log("Added regional chart with", regData.length, "data points");
  }

  console.log(`Extracted ${charts.length} charts from markdown`);
  return charts.slice(0, 5);
}
