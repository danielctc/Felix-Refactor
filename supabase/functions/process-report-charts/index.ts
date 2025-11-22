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

  // Pattern 1: Extract firm counts with years (3,713 firms in 2023, 5,862 in 2024)
  const firmPattern1 = /(\d{1,3}(?:,\d{3})*)\s+firms?\s+(?:in|identified in)\s+(\d{4})/gi;
  const firmPattern2 = /(\d{4})[^0-9]*?(\d{1,3}(?:,\d{3})*)\s+firms?/gi;
  const firmMatches = [...markdown.matchAll(firmPattern1), ...markdown.matchAll(firmPattern2)];
  
  if (firmMatches.length >= 2) {
    const firmData: any[] = [];
    const yearSet = new Set();
    
    firmMatches.forEach(match => {
      let year, count;
      if (match[0].match(firmPattern1)) {
        count = parseInt(match[1].replace(/,/g, ''));
        year = match[2];
      } else {
        year = match[1];
        count = parseInt(match[2].replace(/,/g, ''));
      }
      
      if (year && count && !yearSet.has(year)) {
        yearSet.add(year);
        firmData.push({ year, value: count, label: year });
      }
    });
    
    if (firmData.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'AI Firm Growth Over Time',
        dataKey: 'value',
        xAxisKey: 'label',
        data: firmData.sort((a, b) => parseInt(a.year) - parseInt(b.year))
      });
    }
  }

  // Pattern 2: Employment numbers with increase percentages
  const employmentPattern = /(\d{1,3}(?:,\d{3})*)\s+(?:in\s+)?(\d{4})|(?:to\s+)?(\d{1,3}(?:,\d{3})*)\s+(?:employees?|in AI|employment)/gi;
  const employmentMatches = [...markdown.matchAll(/(\d{1,3}(?:,\d{3})*)\s+employees?\s+in\s+(\d{4})/gi)];
  
  if (employmentMatches.length >= 2) {
    const empData: any[] = [];
    employmentMatches.forEach(match => {
      const count = parseInt(match[1].replace(/,/g, ''));
      const year = match[2];
      if (year && count) {
        empData.push({ year, value: count, label: year });
      }
    });
    
    if (empData.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'AI Employment Growth',
        dataKey: 'value',
        xAxisKey: 'label',
        data: empData.sort((a, b) => parseInt(a.year) - parseInt(b.year))
      });
    }
  }

  // Pattern 3: GDP projections (£79.3 billion by 2035)
  const gdpPattern = /£(\d+(?:\.\d+)?)\s*billion.*?(?:by|in)\s+(\d{4})/gi;
  const gdpMatches = [...markdown.matchAll(gdpPattern)];
  
  if (gdpMatches.length >= 2) {
    const gdpData: any[] = [];
    gdpMatches.forEach(match => {
      const value = parseFloat(match[1]);
      const year = match[2];
      if (year && value) {
        gdpData.push({ year, value, label: year });
      }
    });
    
    if (gdpData.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'Projected GDP Impact (£ Billion)',
        dataKey: 'value',
        xAxisKey: 'label',
        data: gdpData.sort((a, b) => parseInt(a.year) - parseInt(b.year))
      });
    }
  }

  // Pattern 4: Regional percentages (75% in London, SE & East)
  const regionalPattern = /(\d{1,2})%\s+(?:of|in|concentrated in|account for)\s+([\w\s,&]+?)(?:\.|,|regions?)/gi;
  const regionalMatches = [...markdown.matchAll(regionalPattern)];
  
  if (regionalMatches.length >= 2) {
    const regData: any[] = [];
    regionalMatches.slice(0, 3).forEach(match => {
      const percentage = parseInt(match[1]);
      const region = match[2].trim().substring(0, 30);
      if (percentage && region) {
        regData.push({ region, percentage, label: region });
      }
    });
    
    if (regData.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'Regional Distribution',
        dataKey: 'percentage',
        xAxisKey: 'region',
        layout: 'vertical',
        data: regData
      });
    }
  }

  // Pattern 5: Growth rates (58% increase, 34% growth)
  const growthPattern = /(\d{1,3})%\s+(?:increase|growth|rise).*?(?:from|in)\s+(\d{4})\s+to\s+(\d{4})/gi;
  const growthMatches = [...markdown.matchAll(growthPattern)];
  
  if (growthMatches.length >= 2) {
    const growthData: any[] = [];
    growthMatches.forEach(match => {
      const percentage = parseInt(match[1]);
      const fromYear = match[2];
      const toYear = match[3];
      growthData.push({ 
        period: `${fromYear}-${toYear}`,
        percentage,
        label: `${fromYear}-${toYear}`
      });
    });
    
    if (growthData.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'Year-over-Year Growth Rates',
        dataKey: 'percentage',
        xAxisKey: 'label',
        data: growthData
      });
    }
  }

  console.log(`Extracted ${charts.length} charts from markdown`);
  return charts.slice(0, 5);
}
