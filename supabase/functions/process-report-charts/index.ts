const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Chart type analysis using heuristics
async function analyzeChartType(params: {
  data: any[];
  context: string;
  dataDescription: string;
  previousTypes: string[];
}): Promise<{ type: 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter', source: 'heuristic' }> {
  const type = recommendChartTypeHeuristic(params.data, params.previousTypes);
  console.log(`📊 Chart type: ${type} (heuristic)`);
  return { type, source: 'heuristic' };
}

// Call AI chart generation edge function
async function fetchAICharts(markdown: string, reportTitle: string, supabaseUrl: string, serviceRoleKey: string): Promise<any[]> {
  try {
    console.log('🤖 Calling AI chart generation...');
    
    const response = await fetch(`${supabaseUrl}/functions/v1/generate-report-charts-ai`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ markdown, reportTitle }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ AI chart generation failed:', response.status, errorText);
      return [];
    }

    const data = await response.json() as { error?: string; charts?: any[] };
    
    if (data.error) {
      console.error('❌ AI chart generation error:', data.error);
      return [];
    }

    console.log(`✅ AI generated ${data.charts?.length || 0} charts`);
    return data.charts || [];
  } catch (error) {
    console.error('❌ Error fetching AI charts:', error);
    return [];
  }
}

// Select best 8 charts with diversity
function selectBestCharts(allCharts: any[], maxCharts: number): any[] {
  if (allCharts.length <= maxCharts) {
    console.log(`✅ Already have ${allCharts.length} charts (≤ ${maxCharts})`);
    return allCharts;
  }

  console.log(`🎯 Selecting ${maxCharts} diverse charts from ${allCharts.length} candidates`);
  
  // Priority scoring: AI > Table > Regex, with diversity bonus
  const typeCounts = new Map<string, number>();
  const selectedCharts: any[] = [];
  
  // Sort by extraction method priority
  const prioritized = [...allCharts].sort((a, b) => {
    const priorityScore = (chart: any) => {
      if (chart.extraction_method === 'ai') return 3;
      if (chart.extraction_method === 'table') return 2;
      return 1;
    };
    return priorityScore(b) - priorityScore(a);
  });
  
  for (const chart of prioritized) {
    if (selectedCharts.length >= maxCharts) break;
    
    const typeCount = typeCounts.get(chart.type) || 0;
    
    // Add chart if:
    // 1. We don't have 2 of this type yet, OR
    // 2. We have very few charts selected (< 4) and need variety
    if (typeCount < 2 || selectedCharts.length < 4) {
      selectedCharts.push(chart);
      typeCounts.set(chart.type, typeCount + 1);
      console.log(`✅ Selected: "${chart.title}" (${chart.type}, ${chart.extraction_method})`);
    } else {
      console.log(`⏭️ Skipped: "${chart.title}" (${chart.type}, already have ${typeCount})`);
    }
  }
  
  // If still under max, add remaining charts
  if (selectedCharts.length < maxCharts) {
    for (const chart of prioritized) {
      if (selectedCharts.length >= maxCharts) break;
      if (!selectedCharts.includes(chart)) {
        selectedCharts.push(chart);
        console.log(`✅ Added extra: "${chart.title}" (${chart.type}, ${chart.extraction_method})`);
      }
    }
  }
  
  console.log(`📊 Final selection: ${selectedCharts.length} charts with diversity:`);
  const finalTypes = new Map<string, number>();
  selectedCharts.forEach(c => {
    const count = finalTypes.get(c.type) || 0;
    finalTypes.set(c.type, count + 1);
  });
  console.log(`   Types: ${Array.from(finalTypes.entries()).map(([type, count]) => `${type}(${count})`).join(', ')}`);
  
  return selectedCharts;
}

function recommendChartTypeHeuristic(data: any[], previousTypes: string[]): 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter' {
  if (!data || data.length === 0) return 'bar';
  
  const keys = Object.keys(data[0] || {});
  const numericKeys = keys.filter(key => typeof data[0][key] === 'number');
  const dataLength = data.length;
  
  // STRICT diversity enforcement: count how many times each type has been used
  const typeCounts = new Map<string, number>();
  previousTypes.forEach(type => {
    typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
  });
  
  // Helper: check if a type has already been used (stricter diversity)
  const isTypeOverused = (type: string) => (typeCounts.get(type) || 0) >= 2;
  const isTypeUsed = (type: string) => (typeCounts.get(type) || 0) >= 1;
  
  // Time series detection
  const hasTimeKey = keys.some(k => 
    k.toLowerCase().includes('year') || 
    k.toLowerCase().includes('month') ||
    k.toLowerCase().includes('date')
  );
  
  // Prioritize types based on data characteristics, with strict variety enforcement
  const candidates: Array<{ type: 'bar' | 'line' | 'area' | 'pie' | 'radar' | 'scatter', score: number }> = [];
  
  // Scatter: 2 numeric columns, no time key, good data points
  if (!hasTimeKey && numericKeys.length === 2 && dataLength >= 5 && dataLength <= 50) {
    candidates.push({ type: 'scatter', score: isTypeOverused('scatter') ? 1 : (isTypeUsed('scatter') ? 5 : 10) });
  }
  
  // Pie: few categories (2-7), single metric, proportions
  if (dataLength >= 2 && dataLength <= 7 && numericKeys.length === 1) {
    const hasPercentage = keys.some(k => k.toLowerCase().includes('percentage') || k.toLowerCase().includes('percent'));
    if (hasPercentage || dataLength <= 5) {
      candidates.push({ type: 'pie', score: isTypeOverused('pie') ? 1 : (isTypeUsed('pie') ? 4 : 9) });
    }
  }
  
  // Radar: multi-dimensional comparison
  if (numericKeys.length >= 3 && numericKeys.length <= 8 && dataLength >= 1 && dataLength <= 3) {
    candidates.push({ type: 'radar', score: isTypeOverused('radar') ? 1 : (isTypeUsed('radar') ? 5 : 10) });
  }
  
  // Line: time series with single metric
  if (hasTimeKey && numericKeys.length === 1) {
    candidates.push({ type: 'line', score: isTypeOverused('line') ? 2 : (isTypeUsed('line') ? 6 : 11) });
  }
  
  // Area: time series with multiple metrics
  if (hasTimeKey && numericKeys.length > 1) {
    candidates.push({ type: 'area', score: isTypeOverused('area') ? 2 : (isTypeUsed('area') ? 6 : 11) });
  }
  
  // Bar: versatile fallback for category comparisons
  if (dataLength >= 2 && dataLength <= 12) {
    candidates.push({ type: 'bar', score: isTypeOverused('bar') ? 3 : (isTypeUsed('bar') ? 7 : 8) });
  }
  
  // Sort candidates by score (highest first) and pick the best
  candidates.sort((a, b) => b.score - a.score);
  
  if (candidates.length > 0) {
    const selected = candidates[0].type;
    console.log(`🎨 Chart type "${selected}" selected (score: ${candidates[0].score}, used: ${typeCounts.get(selected) || 0} times)`);
    return selected;
  }
  
  // Ultimate fallback
  return 'bar';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const { createClient } = await import("https://esm.sh/@supabase/supabase-js@2");
  
  // Authentication: Accept authenticated user requests via JWT
  const authHeader = req.headers.get('Authorization');
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  
  if (!authHeader) {
    console.error('❌ Unauthorized: Missing authorization header');
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  
  // Verify the user's JWT token
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } }
  });
  
  const { data: { user }, error: authError } = await userClient.auth.getUser();
  
  if (authError || !user) {
    console.error('❌ Unauthorized: Invalid JWT token', authError?.message);
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  
  console.log(`✅ Authenticated user: ${user.id}`);
  
  try {
    // Use service role client for database operations
    const supabase = createClient(supabaseUrl, serviceRoleKey);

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

    // Try multiple possible content locations for different report types
    let markdown = 
      report.output_data?.output?.content ||  // Generated reports
      report.output_data?.markdown ||         // Imported reports
      report.output_data?.text ||             // Alternative format
      "";
    
    const basis = report.output_data?.output?.basis || report.output_data?.basis || [];
    
    if (!markdown) {
      console.log("No markdown content found in any location, skipping chart processing");
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No content to process" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    
    console.log(`✅ Found markdown content (${markdown.length} characters)`);

    // Process citations FIRST
    markdown = processCitations(markdown, basis);

    // Multi-stage extraction: AI → Tables → Regex
    console.log('🎯 Starting chart extraction (AI + Table + Regex methods)');
    
    let rawCharts: any[] = [];
    let extractionStats = { ai: 0, table: 0, regex: 0 };

    // Stage 1: AI-powered chart extraction using Perplexity
    const supabaseUrlForAI = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKeyForAI = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const reportTitle = report.output_data?.title || 'Research Report';
    
    const aiCharts = await fetchAICharts(markdown, reportTitle, supabaseUrlForAI, serviceKeyForAI);
    if (aiCharts.length > 0) {
      rawCharts = [...aiCharts];
      extractionStats.ai = aiCharts.length;
      console.log(`✅ AI extraction found ${aiCharts.length} charts`);
    }

    // Stage 2: Parse markdown tables (supplement AI charts)
    const tableCharts = parseMarkdownTables(markdown);
    // Only add table charts that aren't duplicates (by title similarity)
    const tableUnique = tableCharts.filter(tc => 
      !rawCharts.some(ec => 
        ec.title.toLowerCase().includes(tc.title.toLowerCase().slice(0, 20)) ||
        tc.title.toLowerCase().includes(ec.title.toLowerCase().slice(0, 20))
      )
    );
    if (tableUnique.length > 0) {
      rawCharts = [...rawCharts, ...tableUnique];
      extractionStats.table = tableUnique.length;
      console.log(`✅ Table parsing found ${tableUnique.length} additional charts`);
    }

    // Stage 3: Use regex patterns to supplement (only if we need more charts)
    if (rawCharts.length < 6) {
      console.log('🔍 Running regex pattern extraction...');
      const regexCharts = extractMetricsFromMarkdown(markdown);
      // Only add regex charts that aren't duplicates
      const regexUnique = regexCharts.filter(rc => 
        !rawCharts.some(ec => ec.title === rc.title)
      );
      if (regexUnique.length > 0) {
        rawCharts = [...rawCharts, ...regexUnique];
        extractionStats.regex = regexUnique.length;
        console.log(`✅ Regex patterns found ${regexUnique.length} additional charts`);
      }
    }

    console.log(`📊 Total extraction stats: AI=${extractionStats.ai}, Tables=${extractionStats.table}, Regex=${extractionStats.regex}, Total=${rawCharts.length}`);

    if (!rawCharts || rawCharts.length === 0) {
      console.log("❌ No extractable metrics found with any method");
      
      // Update report with cleaned markdown (citations processed)
      await supabase
        .from("research_reports")
        .update({
          output_data: {
            ...report.output_data,
            output: {
              ...report.output_data.output,
              content: markdown
            }
          },
          updated_at: new Date().toISOString(),
        })
        .eq("id", reportId);
      
      return new Response(JSON.stringify({ 
        success: true, 
        message: "No metrics found for charts, but citations processed" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Analyze chart types with variety tracking - PRESERVE AI-generated types
    const previousTypes: string[] = [];
    const allChartsWithTypes: any[] = [];
    
    for (let index = 0; index < rawCharts.length; index++) {
      const chart = rawCharts[index];
      
      // PRESERVE AI-generated chart types - only use heuristic for non-AI charts
      let chartType: string;
      let source: string;
      
      if (chart.extraction_method === 'ai' && chart.type) {
        // Trust the AI-selected chart type
        chartType = chart.type;
        source = 'ai';
        console.log(`📊 Chart ${index + 1}: "${chart.title}" → ${chartType} (preserved from AI)`);
      } else {
        // Use heuristic for table/regex extracted charts
        const result = await analyzeChartType({
          data: chart.data,
          context: chart.title,
          dataDescription: `Chart showing ${chart.dataKey} by ${chart.xAxisKey}`,
          previousTypes: previousTypes
        });
        chartType = result.type;
        source = result.source;
        console.log(`📊 Chart ${index + 1}: "${chart.title}" → ${chartType} (${source}, ${chart.extraction_method})`);
      }
      
      previousTypes.push(chartType);
      
      allChartsWithTypes.push({
        ...chart,
        type: chartType,
        source: source
      });
    }

    // Limit to max 8 charts with diversity
    console.log(`🎯 Selecting best 8 charts from ${allChartsWithTypes.length} candidates`);
    const chartData = selectBestCharts(allChartsWithTypes, 8);

    // Store chart data AND cleaned markdown (save to both fields for compatibility)
    const { error: updateError } = await supabase
      .from("research_reports")
      .update({
        output_data: {
          ...report.output_data,
          output: {
            ...report.output_data.output,
            content: markdown // Store cleaned markdown with processed citations
          },
          chart_data: chartData,
          chartDataPoints: chartData // For backward compatibility with imported reports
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

// AI extraction removed to prevent wasting credits on 401 errors
// Charts are extracted using table parsing and regex patterns instead

// Process citations in markdown
function processCitations(markdown: string, basis: any[]): string {
  if (!basis || basis.length === 0) {
    console.log('⚠️ No citations to process');
    return markdown;
  }

  console.log(`📚 Processing citations from ${basis.length} basis entries`);
  
  // Collect all citations
  const allCitations: Array<{ url: string; title: string; excerpt?: string }> = [];
  const citationMap = new Map<string, number>(); // Maps citation ID to citation number
  
  basis.forEach((entry: any) => {
    if (entry.citations && Array.isArray(entry.citations)) {
      entry.citations.forEach((citation: any) => {
        if (citation.url && !allCitations.some(c => c.url === citation.url)) {
          allCitations.push({
            url: citation.url,
            title: citation.title || citation.url,
            excerpt: citation.excerpt
          });
        }
      });
    }
  });

  if (allCitations.length === 0) {
    console.log('⚠️ No valid citations found');
    return markdown;
  }

  console.log(`✅ Found ${allCitations.length} unique citations`);

  // Replace [CITE:xxx] markers with numbered references
  let processedMarkdown = markdown;
  let citationCounter = 0;
  
  // Find all citation markers
  const citeRegex = /\[CITE:([^\]]+)\]/g;
  processedMarkdown = processedMarkdown.replace(citeRegex, (match, citationId) => {
    if (!citationMap.has(citationId)) {
      citationCounter++;
      citationMap.set(citationId, citationCounter);
    }
    const citationNumber = citationMap.get(citationId);
    return `[${citationNumber}]`;
  });

  // Append references section
  if (citationMap.size > 0) {
    processedMarkdown += '\n\n## References\n\n';
    
    // Map citation numbers back to URLs
    const citationEntries = Array.from(citationMap.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([citationId, number]) => {
        // Try to find matching citation by ID or index
        const citation = allCitations[number - 1] || allCitations[0];
        return `[${number}] ${citation.title} - ${citation.url}`;
      });
    
    processedMarkdown += citationEntries.join('\n');
    console.log(`✅ Added ${citationEntries.length} references to markdown`);
  }

  return processedMarkdown;
}

// Parse markdown tables with improved logic to handle title rows
function parseMarkdownTables(markdown: string): any[] {
  const charts: any[] = [];
  console.log('📊 Parsing markdown tables...');
  
  const lines = markdown.split('\n');
  let tableCount = 0;

  for (let i = 1; i < lines.length - 1; i++) {
    const line = lines[i].trim();
    
    // Detect separator row: |---|---| or |:---|:---|
    if (/^\|[\s:|-]+\|/.test(line) && line.split('|').filter(s => /^[\s:|-]+$/.test(s)).length >= 2) {
      try {
        tableCount++;
        console.log(`\n🔍 Table ${tableCount} found at line ${i}`);
        
        // Look for header row - check previous 2 lines for multi-column row
        let headerLine = '';
        let headerLineIndex = i - 1;
        
        // Try immediate previous line first
        const prevLine = lines[i - 1].trim();
        if (prevLine.startsWith('|') && prevLine.endsWith('|')) {
          const prevCells = prevLine.slice(1, -1).split('|').map(c => c.trim()).filter(c => c);
          if (prevCells.length >= 2) {
            headerLine = prevLine;
          } else {
            // Single cell (title row), check line before that
            console.log(`   ⚠️ Line ${i-1} is title row, checking line ${i-2}`);
            if (i >= 2) {
              const prevPrevLine = lines[i - 2].trim();
              if (prevPrevLine.startsWith('|') && prevPrevLine.endsWith('|')) {
                const prevPrevCells = prevPrevLine.slice(1, -1).split('|').map(c => c.trim()).filter(c => c);
                if (prevPrevCells.length >= 2) {
                  headerLine = prevPrevLine;
                  headerLineIndex = i - 2;
                }
              }
            }
          }
        }
        
        if (!headerLine) {
          console.log(`   ❌ No valid header row found`);
          continue;
        }
        
        // Parse headers
        const headers = headerLine
          .slice(1, -1)
          .split('|')
          .map(h => h.trim())
          .filter(h => h.length > 0);
        
        console.log(`   ✅ Headers at line ${headerLineIndex}:`, headers);
        
        // Parse data rows (after separator)
        const dataRows: any[] = [];
        for (let j = i + 1; j < lines.length && j < i + 50; j++) {
          const dataLine = lines[j].trim();
          
          // Stop at non-table line or next separator
          if (!dataLine.startsWith('|') || /^\|[\s:|-]+\|/.test(dataLine)) break;
          
          const cells = dataLine
            .slice(1, -1)
            .split('|')
            .map(c => c.trim())
            .filter(c => c.length > 0);
          
          // Skip if cell count doesn't match
          if (cells.length !== headers.length) {
            console.log(`   ⚠️ Row ${j} has ${cells.length} cells, expected ${headers.length}`);
            continue;
          }
          
          const rowData: any = {};
          headers.forEach((header, idx) => {
            const cell = cells[idx];
            // Parse numbers with B/M notation and remove extra text
            let cleaned = cell
              .replace(/[£$%,]/g, '')  // Remove currency symbols
              .replace(/\([^)]*\)/g, '') // Remove text in parentheses
              .replace(/\+/g, '')       // Remove + signs
              .trim()
              .split(/\s+/)[0];        // Take first token only
            
            // Handle B (billions) and M (millions) notation
            let multiplier = 1;
            if (cleaned.toLowerCase().endsWith('b')) {
              multiplier = 1000000000;
              cleaned = cleaned.slice(0, -1);
            } else if (cleaned.toLowerCase().endsWith('m')) {
              multiplier = 1000000;
              cleaned = cleaned.slice(0, -1);
            }
            
            const num = parseFloat(cleaned) * multiplier;
            rowData[header] = !isNaN(num) && cleaned.length > 0 ? num : cell;
          });
          
          dataRows.push(rowData);
        }
        
        console.log(`   📊 Extracted ${dataRows.length} data rows`);
        
        if (dataRows.length < 2) {
          console.log(`   ❌ Not enough data rows (need ≥2)`);
          continue;
        }
        
        // Find label and numeric columns
        const labelKey = headers.find(h => 
          /year|name|category|region|sector|country|firm|company/i.test(h)
        ) || headers[0];
        
        const numericKeys = headers.filter(h => 
          dataRows.every(row => typeof row[h] === 'number')
        );
        
        console.log(`   🏷️ Label column: "${labelKey}"`);
        console.log(`   🔢 Numeric columns (${numericKeys.length}): ${numericKeys.join(', ')}`);
        
        if (numericKeys.length === 0) {
          console.log(`   ❌ No numeric columns found - keeping as table`);
          continue;
        }
        
        // Filter out year columns (values in range 1900-2100)
        const nonYearNumericKeys = numericKeys.filter(key => {
          const values = dataRows.map(row => row[key]);
          const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
          const isYearColumn = avgValue >= 1900 && avgValue <= 2100 && 
                              values.every(v => v >= 1900 && v <= 2100);
          return !isYearColumn;
        });
        
        console.log(`   🔢 Non-year numeric columns (${nonYearNumericKeys.length}): ${nonYearNumericKeys.join(', ')}`);
        
        // Prioritize meaningful value columns
        const valueKey = nonYearNumericKeys.find(h => 
          /arr|revenue|valuation|value|amount|price|cost|funding|investment|market|sales/i.test(h)
        ) || nonYearNumericKeys[0] || numericKeys[0];
        
        console.log(`   💰 Selected value column: "${valueKey}"`);
        
        // Check if this column actually has enough numeric data to chart
        // Look at the ORIGINAL cells to see if they have "Not Disclosed", "N/A", etc.
        const originalValueColumn = headers.indexOf(valueKey);
        let numericValueCount = 0;
        let totalNonEmptyValues = 0;
        
        for (let j = i + 1; j < lines.length && j < i + 50; j++) {
          const dataLine = lines[j].trim();
          if (!dataLine.startsWith('|') || /^\|[\s:|-]+\|/.test(dataLine)) break;
          
          const cells = dataLine.slice(1, -1).split('|').map(c => c.trim());
          if (cells[originalValueColumn]) {
            const cellValue = cells[originalValueColumn];
            if (cellValue.length > 0) totalNonEmptyValues++;
            
            // Check if it's actually numeric data (not "Not Disclosed", "N/A", etc.)
            const isNumeric = /^[\d\$£€,.\+BMbm\s]+$/.test(cellValue) && 
                            !/not\s+disclosed|n\/a|unknown|tbd|pending|private|confidential/i.test(cellValue);
            if (isNumeric) numericValueCount++;
          }
        }
        
        const numericPercentage = totalNonEmptyValues > 0 ? numericValueCount / totalNonEmptyValues : 0;
        console.log(`   📊 Value column "${valueKey}" has ${numericValueCount}/${totalNonEmptyValues} numeric values (${Math.round(numericPercentage * 100)}%)`);
        
        // CONSERVATIVE APPROACH: If less than 80% of values are numeric, keep as table
        // Tables with lots of "Not Disclosed" or missing data are better shown as tables
        if (numericPercentage < 0.8) {
          console.log(`   ❌ Too many non-numeric values (${Math.round((1 - numericPercentage) * 100)}%) - keeping as table for better readability`);
          continue;
        }
        
        // Also skip if we'd lose too much information (less than 50% of rows would be shown)
        const chartableRowCount = dataRows.filter(row => typeof row[valueKey] === 'number' && row[valueKey] > 0).length;
        const rowRetentionRate = chartableRowCount / dataRows.length;
        
        if (rowRetentionRate < 0.5) {
          console.log(`   ❌ Would lose too much data (only ${Math.round(rowRetentionRate * 100)}% of rows chartable) - keeping as table`);
          continue;
        }
        
        // Get title from nearby heading
        let title = `Table ${tableCount}`;
        for (let k = Math.max(0, headerLineIndex - 15); k < headerLineIndex; k++) {
          const headingMatch = lines[k].match(/^#{1,4}\s+(.+)/);
          if (headingMatch) {
            title = headingMatch[1].trim();
          }
        }
        
        // Create chart with selected value column, filtering out non-numeric values
        const chartData = dataRows
          .filter(row => typeof row[valueKey] === 'number' && row[valueKey] > 0)
          .map(row => ({
            label: String(row[labelKey] || ''),
            value: row[valueKey]
          }));
        
        // Only create chart if we have at least 2 valid data points
        if (chartData.length < 2) {
          console.log(`   ❌ Not enough valid data points after filtering (${chartData.length}) - keeping as table`);
          continue;
        }
        
        charts.push({
          title,
          data: chartData,
          dataKey: 'value',
          xAxisKey: 'label',
          extraction_method: 'table'
        });
        
        console.log(`   ✅ Chart created: "${title}" (${chartData.length} points)\n`);
      } catch (error) {
        console.error(`   ❌ Error parsing table ${tableCount}:`, error);
      }
    }
  }

  console.log(`\n📊 Final: ${charts.length} charts from ${tableCount} tables`);
  return charts;
}

function extractMetricsFromMarkdown(markdown: string): any[] {
  const charts: any[] = [];
  console.log("Starting regex extraction from", markdown.length, "chars");

  // Pattern 1: SME percentage breakdown "95% of all identified AI companies [are SMEs]"
  const smeData: Array<{segment: string, percentage: number}> = [];
  const smePattern = /(?:\*\*)?(\d{1,3})%?(?:\*\*)?\s+of\s+(?:all\s+)?(?:identified\s+)?AI\s+companies/gi;
  let match;
  while ((match = smePattern.exec(markdown)) !== null) {
    const percentage = parseInt(match[1]);
    if (percentage >= 10 && percentage <= 100) {
      smeData.push({ segment: 'SMEs', percentage });
      smeData.push({ segment: 'Large Corps', percentage: 100 - percentage });
      break; // Only need first match
    }
  }
  if (smeData.length > 0) {
    charts.push({
      title: 'UK AI Company Composition by Size',
      dataKey: 'percentage',
      xAxisKey: 'segment',
      data: smeData,
      extraction_method: 'regex'
    });
  }

  // Pattern 2: Year-over-year adoption "from 55% in 2023 to 75% in 2024"
  const adoptionYears: Map<string, number> = new Map();
  const adoptionPattern = /from\s+(?:\*\*)?(\d{1,3})%?(?:\*\*)?\s+in\s+(?:\*\*)?(\d{4})(?:\*\*)?\s+to\s+(?:\*\*)?(\d{1,3})%?(?:\*\*)?\s+in\s+(?:\*\*)?(\d{4})(?:\*\*)?/gi;
  while ((match = adoptionPattern.exec(markdown)) !== null) {
    adoptionYears.set(match[2], parseInt(match[1]));
    adoptionYears.set(match[4], parseInt(match[3]));
  }
  if (adoptionYears.size >= 2) {
    const data = Array.from(adoptionYears.entries())
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([year, percentage]) => ({ year, percentage }));
    charts.push({
      title: 'Generative AI Adoption Rate (%)',
      dataKey: 'percentage',
      xAxisKey: 'year',
      data,
      extraction_method: 'regex'
    });
  }

  // Pattern 3: Skills vs Computing barrier "71% report lack of skills, 66% cite computing"
  const barrierData: Array<{barrier: string, percentage: number}> = [];
  const skillsMatch = markdown.match(/(?:\*\*)?(\d{1,3})%?(?:\*\*)?\s+of\s+businesses\s+report\s+a\s+lack\s+of\s+AI\s+skills/i);
  const computeMatch = markdown.match(/(?:\*\*)?(\d{1,3})%?(?:\*\*)?\s+(?:who\s+)?cite\s+a\s+lack\s+of\s+computing/i);
  if (skillsMatch && computeMatch) {
    barrierData.push({ barrier: 'Skills Gap', percentage: parseInt(skillsMatch[1]) });
    barrierData.push({ barrier: 'Computing Power', percentage: parseInt(computeMatch[1]) });
  }
  if (barrierData.length >= 2) {
    charts.push({
      title: 'Top AI Adoption Barriers (%)',
      dataKey: 'percentage',
      xAxisKey: 'barrier',
      data: barrierData.sort((a, b) => b.percentage - a.percentage),
      extraction_method: 'regex'
    });
  }

  // Pattern 4: Investment amounts "£2.9 billion" and "$3.5 billion"
  const investmentData: Map<string, number> = new Map();
  const investmentPattern = /(?:\*\*)?(?:£|\$)(\d+(?:\.\d+)?)\s*billion(?:\*\*)?/gi;
  while ((match = investmentPattern.exec(markdown)) !== null) {
    const value = parseFloat(match[1]);
    if (value >= 1 && value <= 100) {
      const context = markdown.substring(Math.max(0, match.index - 80), match.index + 50).toLowerCase();
      let category = 'Investment';
      if (context.includes('inward')) category = 'Inward Investment';
      else if (context.includes('vc') || context.includes('london')) category = 'VC Funding';
      else if (context.includes('gdp') || context.includes('economic')) category = 'GDP Impact';
      
      if (!investmentData.has(category) || investmentData.get(category)! < value) {
        investmentData.set(category, value);
      }
    }
  }
  if (investmentData.size >= 2) {
    const data = Array.from(investmentData.entries())
      .map(([category, value]) => ({ category, value }))
      .sort((a, b) => b.value - a.value);
    charts.push({
      title: 'UK AI Investment & Economic Impact (£ Billions)',
      dataKey: 'value',
      xAxisKey: 'category',
      data,
      extraction_method: 'regex'
    });
  }

  // Pattern 5: Firm growth over time "5,800 firms in 2024" with growth rate
  const firmData: Map<string, number> = new Map();
  // More flexible pattern: match numbers before "firms" or "companies" and years
  const firmPattern1 = /(?:over\s+)?(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)?\s+(?:AI\s+)?(?:firms?|companies)\s+(?:in|by)\s+(?:\*\*)?(\d{4})(?:\*\*)?/gi;
  const firmPattern2 = /(?:identified|total)\s+(?:of\s+)?(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)?\s+(?:AI\s+)?(?:firms?|companies)/gi;
  
  while ((match = firmPattern1.exec(markdown)) !== null) {
    const count = parseInt(match[1].replace(/,/g, ''));
    const year = match[2];
    if (count > 100) {
      firmData.set(year, Math.max(firmData.get(year) || 0, count));
    }
  }
  
  // Also try pattern without explicit year
  if (firmData.size === 0) {
    while ((match = firmPattern2.exec(markdown)) !== null) {
      const count = parseInt(match[1].replace(/,/g, ''));
      if (count > 1000) {
        firmData.set('2024', count); // Assume current year
      }
    }
  }
  
  // Calculate earlier year from growth rate
  const growthMatch = markdown.match(/(?:increase|growth)\s+(?:of\s+)?(?:\*\*)?(\d{1,3})%?(?:\*\*)?/i);
  if (growthMatch && firmData.has('2024')) {
    const growthRate = parseInt(growthMatch[1]);
    const current = firmData.get('2024')!;
    const previous = Math.round(current / (1 + growthRate / 100));
    firmData.set('2022', previous);
  }
  
  if (firmData.size >= 2) {
    const data = Array.from(firmData.entries())
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([year, value]) => ({ year, value }));
    charts.push({
      title: 'UK AI Firm Count Growth',
      dataKey: 'value',
      xAxisKey: 'year',
      data,
      extraction_method: 'regex'
    });
  }

  // Pattern 6: Regional distribution - London vs Rest
  const regionData: Array<{region: string, percentage: number}> = [];
  const londonMatch = markdown.match(/London[^.]{0,100}?(?:\*\*)?(\d{1,3})%?(?:\*\*)?/i);
  if (londonMatch) {
    const londonPct = parseInt(londonMatch[1]);
    if (londonPct >= 50 && londonPct <= 90) {
      regionData.push({ region: 'London & South East', percentage: londonPct });
      regionData.push({ region: 'Rest of UK', percentage: 100 - londonPct });
    }
  }
  if (regionData.length >= 2) {
    charts.push({
      title: 'Geographic Distribution of AI Firms (%)',
      dataKey: 'percentage',
      xAxisKey: 'region',
      data: regionData,
      extraction_method: 'regex'
    });
  }

  // Pattern 7: Employment growth "86,139 in 2024" with growth rate
  const empData: Map<string, number> = new Map();
  // More flexible patterns for employment
  const empPattern1 = /(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)?\s+in\s+(?:\*\*)?(\d{4})(?:\*\*)?/gi;
  const empPattern2 = /employment[^.]{0,50}?(?:\*\*)?(\d{1,3}(?:,\d{3})*)(?:\*\*)?/gi;
  
  // Try context-based matching first
  while ((match = empPattern1.exec(markdown)) !== null) {
    const context = markdown.substring(Math.max(0, match.index - 80), match.index + 30).toLowerCase();
    if (context.includes('employ') || context.includes('job') || context.includes('worker')) {
      const count = parseInt(match[1].replace(/,/g, ''));
      const year = match[2];
      if (count > 10000 && count < 500000) {
        empData.set(year, count);
      }
    }
  }
  
  // Try standalone employment numbers if no matches yet
  if (empData.size === 0) {
    while ((match = empPattern2.exec(markdown)) !== null) {
      const count = parseInt(match[1].replace(/,/g, ''));
      if (count > 10000 && count < 500000) {
        empData.set('2024', count);
      }
    }
  }
  
  // Calculate previous year from growth
  const empGrowthMatch = markdown.match(/employment\s+(?:has\s+)?increased?\s+by\s+(?:\*\*)?(\d{1,3})%?(?:\*\*)?/i);
  if (empGrowthMatch && empData.has('2024')) {
    const growthRate = parseInt(empGrowthMatch[1]);
    const current = empData.get('2024')!;
    const previous = Math.round(current / (1 + growthRate / 100));
    empData.set('2023', previous);
  }
  
  if (empData.size >= 2) {
    const data = Array.from(empData.entries())
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([year, value]) => ({ year, value }));
    charts.push({
      title: 'AI-Related Employment Growth',
      dataKey: 'value',
      xAxisKey: 'year',
      data,
      extraction_method: 'regex'
    });
  }

  // Pattern 8: GDP projections over years - more flexible
  const gdpData: Map<string, number> = new Map();
  // Try multiple GDP-related patterns
  const gdpPattern1 = /(?:\*\*)?£(\d+(?:\.\d+)?)\s*billion(?:\*\*)?.*?(?:by|in)\s+(?:\*\*)?(\d{4})(?:\*\*)?/gi;
  const gdpPattern2 = /GDP[^.]{0,80}?(?:\*\*)?(\d+(?:\.\d+)?)%?(?:\*\*)?/gi;
  const gdpPattern3 = /(?:contribute|impact|boost)[^.]{0,50}?(?:\*\*)?£(\d+(?:\.\d+)?)\s*billion(?:\*\*)?/gi;
  
  // Pattern 1: Explicit GDP with year
  while ((match = gdpPattern1.exec(markdown)) !== null) {
    const context = markdown.substring(Math.max(0, match.index - 50), match.index + 100);
    if (context.toLowerCase().includes('gdp') || context.toLowerCase().includes('economic')) {
      const value = parseFloat(match[1]);
      const year = match[2];
      if (value >= 1 && value <= 500) {
        gdpData.set(year, value);
      }
    }
  }
  
  // Pattern 2: GDP percentage increases
  if (gdpData.size < 2) {
    while ((match = gdpPattern2.exec(markdown)) !== null) {
      const percentStr = match[1];
      const percent = parseFloat(percentStr);
      const context = markdown.substring(match.index, Math.min(markdown.length, match.index + 150));
      const yearMatch = context.match(/(\d{4})/);
      if (yearMatch && percent >= 1 && percent <= 20) {
        // Convert percentage to £billions assuming baseline UK GDP of ~£2,500bn
        const value = (percent / 100) * 2500;
        gdpData.set(yearMatch[1], parseFloat(value.toFixed(1)));
      }
    }
  }
  
  // Pattern 3: Economic contribution/impact amounts
  if (gdpData.size === 0) {
    while ((match = gdpPattern3.exec(markdown)) !== null) {
      const value = parseFloat(match[1]);
      const context = markdown.substring(match.index, Math.min(markdown.length, match.index + 150));
      const yearMatch = context.match(/(\d{4})/);
      if (yearMatch && value >= 1 && value <= 500) {
        gdpData.set(yearMatch[1], value);
      }
    }
  }
  if (gdpData.size >= 2) {
    const data = Array.from(gdpData.entries())
      .sort((a, b) => parseInt(a[0]) - parseInt(b[0]))
      .map(([year, value]) => ({ year, value }));
    charts.push({
      title: 'Projected AI Economic Impact (£ Billions)',
      dataKey: 'value',
      xAxisKey: 'year',
      data,
      extraction_method: 'regex'
    });
  }

  console.log(`📊 Extracted ${charts.length} charts from text patterns`);
  return charts;
}
