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
  console.log("First 500 chars of markdown:", markdown.substring(0, 500));

  // Chart 1: AI Firm Growth - "5,862 firms in 2024" and growth rates
  const firmData: Map<string, number> = new Map();
  const firmPattern1 = /(\d{1,3}(?:,\d{3})*)\s+firms?\s+(?:have been identified|identified|in the scope).*?(\d{4})/gi;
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
  
  console.log("Firm data extracted:", firmData.size, "entries", Array.from(firmData.entries()));
  if (firmData.size >= 2) {
    const data = Array.from(firmData.entries())
      .map(([year, value]) => ({ year, value, label: year }))
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    charts.push({
      type: 'bar',
      title: 'AI Firm Growth Over Time',
      dataKey: 'value',
      xAxisKey: 'label',
      data
    });
    console.log("Added firm growth chart with", data.length, "data points");
  } else {
    console.log("Not enough firm data points:", firmData.size);
  }

  // Chart 2: AI Employment Growth - "86,139 people in 2024"
  const empData: Map<string, number> = new Map();
  const empPattern = /(?:total of\s+)?(\d{1,3}(?:,\d{3})*)\s+(?:people|workers|employees|individuals)\s+(?:in|for)\s+(\d{4})/gi;
  const empPattern2 = /increased by \d+%,?\s+to a total of\s+(\d{1,3}(?:,\d{3})*)\s+in\s+(\d{4})/gi;
  
  while ((match = empPattern.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 10000 && count < 200000) {
      empData.set(year, Math.max(empData.get(year) || 0, count));
    }
  }
  
  while ((match = empPattern2.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 10000) {
      empData.set(year, Math.max(empData.get(year) || 0, count));
    }
  }
  
  console.log("Employment data extracted:", empData.size, "entries", Array.from(empData.entries()));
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
  } else {
    console.log("Not enough employment data points:", empData.size);
  }

  // Chart 3: GDP Impact Projections - "£79.3 billion by 2035"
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
    console.log("Added GDP projection chart with", data.length, "data points");
  }

  // Chart 4: AI Adoption Trends - "from 55% to 75%" or "increased from X% to Y%"
  const adoptionData: Array<{category: string, before: number, after: number}> = [];
  const adoptionPattern = /(?:from|increased from)\s+(\d{1,3})%\s+(?:to|in \d{4} to)\s+(\d{1,3})%/gi;
  
  while ((match = adoptionPattern.exec(markdown)) !== null) {
    const before = parseInt(match[1]);
    const after = parseInt(match[2]);
    if (before > 0 && after > before && after <= 100) {
      const contextStart = Math.max(0, match.index - 100);
      const contextEnd = Math.min(markdown.length, match.index + match[0].length + 50);
      const context = markdown.substring(contextStart, contextEnd).toLowerCase();
      
      let category = "AI Adoption";
      if (context.includes("generative ai") || context.includes("gen ai")) {
        category = "Generative AI";
      } else if (context.includes("overall") || context.includes("general")) {
        category = "Overall AI";
      }
      
      adoptionData.push({ category, before, after });
    }
  }
  
  if (adoptionData.length >= 1) {
    const data = adoptionData.map(item => [
      { category: item.category, year: "Before", percentage: item.before },
      { category: item.category, year: "After", percentage: item.after }
    ]).flat();
    
    charts.push({
      type: 'bar',
      title: 'AI Adoption Trends (%)',
      dataKey: 'percentage',
      xAxisKey: 'year',
      data
    });
    console.log("Added adoption trends chart with", adoptionData.length, "categories");
  }

  // Chart 5: Barriers to AI Adoption - "71% skills" vs "66% computing"
  const barrierData: Array<{barrier: string, percentage: number}> = [];
  const barrierPattern = /(\d{1,3})%\s+of\s+(?:businesses|companies|firms)\s+(?:report|cite|identify|mention)[^.]{0,100}?(skills?|computing?|infrastructure|data|talent|cost)/gi;
  
  while ((match = barrierPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    const barrier = match[2].toLowerCase();
    
    if (percentage > 10 && percentage <= 100) {
      let barrierName = barrier;
      if (barrier.includes("skill")) barrierName = "Skills Gap";
      else if (barrier.includes("comput") || barrier.includes("infrastructure")) barrierName = "Computing Resources";
      else if (barrier.includes("data")) barrierName = "Data Quality";
      else if (barrier.includes("cost")) barrierName = "Cost";
      else if (barrier.includes("talent")) barrierName = "Talent Shortage";
      
      barrierData.push({ barrier: barrierName, percentage });
    }
  }
  
  // Deduplicate barriers
  const uniqueBarriers = new Map<string, number>();
  barrierData.forEach(item => {
    if (!uniqueBarriers.has(item.barrier) || uniqueBarriers.get(item.barrier)! < item.percentage) {
      uniqueBarriers.set(item.barrier, item.percentage);
    }
  });
  
  if (uniqueBarriers.size >= 2) {
    const data = Array.from(uniqueBarriers.entries())
      .map(([barrier, percentage]) => ({ barrier, percentage }))
      .sort((a, b) => b.percentage - a.percentage);
    charts.push({
      type: 'bar',
      title: 'Barriers to AI Adoption (%)',
      dataKey: 'percentage',
      xAxisKey: 'barrier',
      layout: 'vertical',
      data
    });
    console.log("Added barriers chart with", data.length, "data points");
  }

  // Chart 6: Regional Distribution - "75% in London"
  const regData: Array<{region: string, percentage: number}> = [];
  const regPattern = /(?:approximately\s+)?(\d{1,3})%\s+(?:of|in|account for).*?(?:London[^.]{0,80}?(?:South East|East of England)|registered office locations)/gi;
  
  while ((match = regPattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    if (percentage > 10 && percentage <= 100) {
      const contextStart = Math.max(0, match.index - 50);
      const contextEnd = Math.min(markdown.length, match.index + match[0].length + 100);
      const context = markdown.substring(contextStart, contextEnd);
      
      if (context.includes("London") || context.includes("South East")) {
        regData.push({ region: "London, SE & East", percentage });
      } else {
        regData.push({ region: "Other Regions", percentage: 100 - percentage });
      }
    }
  }
  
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
      title: 'Regional Distribution of AI Firms (%)',
      dataKey: 'percentage',
      xAxisKey: 'region',
      layout: 'vertical',
      data
    });
    console.log("Added regional distribution chart with", data.length, "data points");
  }

  console.log(`Extracted ${charts.length} total charts from markdown`);
  return charts.slice(0, 6);
}
