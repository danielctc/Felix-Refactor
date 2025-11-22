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

  // Pattern 1: Firm counts - "5,862 firms in 2024" matches exactly
  const firmData: Map<string, number> = new Map();
  // Pattern: "5,862 firms have been identified within the scope of this 2024"
  const firmPattern1 = /(\d{1,3}(?:,\d{3})*)\s+firms?\s+(?:have been identified|identified|in the scope).*?(\d{4})/gi;
  // Pattern: "increase of 58% from 3,713 firms in 2023"
  const firmPattern2 = /(\d{1,3}(?:,\d{3})*)\s+firms?\s+in\s+(\d{4})/gi;
  
  let match;
  while ((match = firmPattern1.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 100) {
      firmData.set(year, Math.max(firmData.get(year) || 0, count));
    }
  }
  firmPattern1.lastIndex = 0;
  
  while ((match = firmPattern2.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 100) {
      firmData.set(year, Math.max(firmData.get(year) || 0, count));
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
    console.log("Added firm growth chart with", data.length, "data points:", data);
  }

  // Pattern 2: Employment - "86,139 in 2024" or "increased by 34%, to a total of 86,139"
  const empData: Map<string, number> = new Map();
  // Look for patterns like "86,139 in 2024" or "total of 86,139 in 2024"
  const empPattern = /(?:total of\s+)?(\d{1,3}(?:,\d{3})*)\s+in\s+(\d{4})/gi;
  
  while ((match = empPattern.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    // Filter for employment-sized numbers (typically 10k+)
    if (count > 10000 && count < 200000) {
      empData.set(year, Math.max(empData.get(year) || 0, count));
    }
  }
  
  // Also look for the pattern "increased by X%, to a total of Y in 2024"
  const empPattern2 = /increased by \d+%,?\s+to a total of\s+(\d{1,3}(?:,\d{3})*)\s+in\s+(\d{4})/gi;
  while ((match = empPattern2.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 10000) {
      empData.set(year, Math.max(empData.get(year) || 0, count));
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
    console.log("Added employment chart with", data.length, "data points:", data);
  }

  // Pattern 3: GDP projections - "£79.3 billion by 2035"
  const gdpData: Map<string, number> = new Map();
  const gdpPattern = /£(\d+(?:\.\d+)?)\s*billion[^0-9]{0,50}?(?:by|in)\s+(\d{4})/gi;
  
  while ((match = gdpPattern.exec(markdown)) !== null) {
    const value = parseFloat(match[1]);
    const year = match[2];
    if (value && year) {
      gdpData.set(year, Math.max(gdpData.get(year) || 0, value));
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
    console.log("Added GDP chart with", data.length, "data points:", data);
  }

  // Pattern 4: Regional percentages - "75% of registered office locations"
  const regData: Array<{region: string, percentage: number}> = [];
  // Pattern: "75% of registered office locations" or "approximately 75%"
  const regPattern = /(?:approximately\s+)?(\d{1,2})%\s+(?:of|in|account for).*?(?:London[^.]{0,80}?(?:South East|East of England)|registered office locations)/gi;
  
  while ((match = regPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    if (percentage > 10 && percentage <= 100) {
      // Extract the region description
      const contextStart = Math.max(0, match.index - 50);
      const contextEnd = Math.min(markdown.length, match.index + match[0].length + 100);
      const context = markdown.substring(contextStart, contextEnd);
      
      if (context.includes("London") || context.includes("South East")) {
        regData.push({
          region: "London, SE & East",
          percentage
        });
      } else {
        regData.push({
          region: "Other regions",
          percentage: 100 - percentage
        });
      }
    }
  }
  
  // Deduplicate and ensure we have at least 2 data points
  const uniqueRegions = new Map<string, number>();
  regData.forEach(item => {
    if (!uniqueRegions.has(item.region) || uniqueRegions.get(item.region)! < item.percentage) {
      uniqueRegions.set(item.region, item.percentage);
    }
  });
  
  if (uniqueRegions.size >= 2) {
    const data = Array.from(uniqueRegions.entries()).map(([region, percentage]) => ({
      region,
      percentage
    }));
    charts.push({
      type: 'bar',
      title: 'Regional Distribution (%)',
      dataKey: 'percentage',
      xAxisKey: 'region',
      layout: 'vertical',
      data
    });
    console.log("Added regional chart with", data.length, "data points:", data);
  }

  console.log(`Extracted ${charts.length} total charts from markdown`);
  return charts.slice(0, 5);
}
