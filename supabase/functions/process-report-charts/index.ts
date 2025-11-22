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

  // Extract year-over-year growth patterns (e.g., firm counts, employment)
  const firmGrowthMatch = markdown.match(/(\d{4})[^\d]*?(\d{1,3}(?:,\d{3})*)\s+firms?/gi);
  if (firmGrowthMatch && firmGrowthMatch.length >= 2) {
    const data: any[] = [];
    firmGrowthMatch.forEach(match => {
      const yearMatch = match.match(/(\d{4})/);
      const countMatch = match.match(/(\d{1,3}(?:,\d{3})*)/);
      if (yearMatch && countMatch) {
        data.push({
          year: yearMatch[1],
          value: parseInt(countMatch[1].replace(/,/g, '')),
          label: yearMatch[1]
        });
      }
    });
    if (data.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'AI Firm Growth',
        dataKey: 'value',
        xAxisKey: 'label',
        data: data.sort((a, b) => parseInt(a.year) - parseInt(b.year))
      });
    }
  }

  // Extract employment numbers
  const employmentMatch = markdown.match(/(\d{1,3}(?:,\d{3})*)\s+(?:employees?|employment)/gi);
  if (employmentMatch && employmentMatch.length >= 2) {
    const data: any[] = [];
    const yearMatches = markdown.match(/(?:in\s+)?(\d{4})[^\d]*?(\d{1,3}(?:,\d{3})*)\s+(?:employees?|employment)/gi);
    if (yearMatches) {
      yearMatches.forEach(match => {
        const yearMatch = match.match(/(\d{4})/);
        const countMatch = match.match(/(\d{1,3}(?:,\d{3})*)/);
        if (yearMatch && countMatch) {
          data.push({
            year: yearMatch[1],
            value: parseInt(countMatch[1].replace(/,/g, '')),
            label: yearMatch[1]
          });
        }
      });
      if (data.length >= 2) {
        charts.push({
          type: 'bar',
          title: 'Employment Growth',
          dataKey: 'value',
          xAxisKey: 'label',
          data: data.sort((a, b) => parseInt(a.year) - parseInt(b.year))
        });
      }
    }
  }

  // Extract GDP/economic impact projections
  const gdpMatch = markdown.match(/£(\d+(?:\.\d+)?)\s*billion/gi);
  if (gdpMatch && gdpMatch.length >= 2) {
    const data: any[] = [];
    const projectionMatches = markdown.match(/(?:by\s+)?(\d{4})[^\d]*?£(\d+(?:\.\d+)?)\s*billion/gi);
    if (projectionMatches) {
      projectionMatches.forEach(match => {
        const yearMatch = match.match(/(\d{4})/);
        const valueMatch = match.match(/£(\d+(?:\.\d+)?)/);
        if (yearMatch && valueMatch) {
          data.push({
            year: yearMatch[1],
            value: parseFloat(valueMatch[1]),
            label: yearMatch[1]
          });
        }
      });
      if (data.length >= 2) {
        charts.push({
          type: 'bar',
          title: 'Projected GDP Impact (£ Billion)',
          dataKey: 'value',
          xAxisKey: 'label',
          data: data.sort((a, b) => parseInt(a.year) - parseInt(b.year))
        });
      }
    }
  }

  // Extract percentage distributions
  const percentageMatch = markdown.match(/(\d{1,3})%[^\d]*?([\w\s,&]+?)(?:account|represent|comprise)/gi);
  if (percentageMatch && percentageMatch.length >= 2) {
    const data: any[] = [];
    percentageMatch.slice(0, 5).forEach(match => {
      const percentMatch = match.match(/(\d{1,3})%/);
      const labelMatch = match.match(/(\d{1,3})%[^\d]*?([\w\s,&]+?)(?:account|represent|comprise)/i);
      if (percentMatch && labelMatch && labelMatch[2]) {
        data.push({
          category: labelMatch[2].trim(),
          percentage: parseInt(percentMatch[1])
        });
      }
    });
    if (data.length >= 2) {
      charts.push({
        type: 'bar',
        title: 'Distribution Analysis',
        dataKey: 'percentage',
        xAxisKey: 'category',
        layout: 'vertical',
        data: data
      });
    }
  }

  return charts.slice(0, 4); // Limit to 4 charts max
}
