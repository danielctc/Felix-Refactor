// @ts-nocheck
interface QualityMetrics {
  word_count: number;
  chart_count: number;
  section_count: number;
  tool_calls_count: number;
  context_bundle_count: number;
  external_sources_count: number;
  generation_time_seconds: number;
}

interface QualityScoreResult {
  overall_score: number;
  completeness_score: number;
  depth_score: number;
  visualization_score: number;
  freshness_score: number;
}

/**
 * Calculate quality score for a generated report
 * Returns scores from 0 to 100
 */
export function calculateQualityScore(
  metrics: QualityMetrics,
  reportType: string = 'vendor'
): QualityScoreResult {
  // Target thresholds (adjust based on report type)
  const targets = {
    vendor: { words: 8000, charts: 18, sections: 12, tools: 3 },
    practice: { words: 15000, charts: 40, sections: 20, tools: 5 },
    technology: { words: 10000, charts: 25, sections: 15, tools: 4 },
    comparison: { words: 12000, charts: 30, sections: 18, tools: 4 },
  };

  const target = targets[reportType as keyof typeof targets] || targets.vendor;

  // Completeness Score (0-1): Did we hit target metrics?
  const wordScore = Math.min(metrics.word_count / target.words, 1.0);
  const chartScore = Math.min(metrics.chart_count / target.charts, 1.0);
  const sectionScore = Math.min(metrics.section_count / target.sections, 1.0);
  const completeness_score = (wordScore * 0.4 + chartScore * 0.3 + sectionScore * 0.3);

  // Depth Score (0-1): How thoroughly researched?
  const toolScore = Math.min(metrics.tool_calls_count / target.tools, 1.0);
  const contextScore = Math.min(metrics.context_bundle_count / 5, 1.0); // Expect ~5 context bundles
  const sourcesScore = Math.min(metrics.external_sources_count / 10, 1.0); // Expect ~10 external sources
  const depth_score = (toolScore * 0.4 + contextScore * 0.3 + sourcesScore * 0.3);

  // Visualization Score (0-1): Quality of data presentation
  const chartDensity = metrics.word_count > 0 ? metrics.chart_count / (metrics.word_count / 1000) : 0;
  const idealChartDensity = 2.5; // ~2.5 charts per 1000 words
  const visualization_score = Math.min(chartDensity / idealChartDensity, 1.0);

  // Freshness Score (0-1): How quickly was it generated?
  const targetTime = 120; // 2 minutes is excellent
  const maxTime = 600; // 10 minutes is acceptable
  let freshness_score = 1.0;
  if (metrics.generation_time_seconds > targetTime) {
    freshness_score = Math.max(
      1.0 - (metrics.generation_time_seconds - targetTime) / (maxTime - targetTime),
      0.0
    );
  }

  // Overall Score: Weighted average (convert to 0-100)
  const overall_score = (
    completeness_score * 0.35 +
    depth_score * 0.30 +
    visualization_score * 0.20 +
    freshness_score * 0.15
  ) * 100;

  return {
    overall_score: parseFloat(overall_score.toFixed(2)),
    completeness_score: parseFloat((completeness_score * 100).toFixed(2)),
    depth_score: parseFloat((depth_score * 100).toFixed(2)),
    visualization_score: parseFloat((visualization_score * 100).toFixed(2)),
    freshness_score: parseFloat((freshness_score * 100).toFixed(2)),
  };
}

/**
 * Select active experiment for this report type
 * Returns null if no active experiments
 */
export async function selectExperiment(
  reportType: string,
  supabaseClient: any
): Promise<{ id: string; variant: 'control' | 'variant'; prompt: string } | null> {
  const { data: experiments, error } = await supabaseClient
    .from('prompt_experiments')
    .select('*')
    .eq('status', 'active')
    .or(`report_type.eq.${reportType},report_type.is.null`)
    .limit(1)
    .maybeSingle();

  if (error || !experiments) {
    return null;
  }

  // Randomly assign to control or variant based on traffic split
  const random = Math.random();
  const useVariant = random < experiments.traffic_split;

  return {
    id: experiments.id,
    variant: useVariant ? 'variant' : 'control',
    prompt: useVariant ? experiments.variant_prompt : experiments.control_prompt,
  };
}

/**
 * Update experiment statistics with new report results
 */
export async function updateExperimentStats(
  experimentId: string,
  variant: 'control' | 'variant',
  qualityScore: number,
  supabaseClient: any
): Promise<void> {
  // Fetch current experiment data
  const { data: experiment, error: fetchError } = await supabaseClient
    .from('prompt_experiments')
    .select('*')
    .eq('id', experimentId)
    .single();

  if (fetchError || !experiment) {
    console.error('Failed to fetch experiment:', fetchError);
    return;
  }

  // Update counts and averages (scores are now 0-100, not 0-1)
  const isControl = variant === 'control';
  const currentCount = isControl ? experiment.control_reports : experiment.variant_reports;
  const currentAvg = isControl ? experiment.control_avg_score : experiment.variant_avg_score;

  const newCount = currentCount + 1;
  const newAvg = currentAvg 
    ? ((currentAvg * currentCount) + qualityScore) / newCount
    : qualityScore;

  const updates: any = isControl
    ? { control_reports: newCount, control_avg_score: parseFloat(newAvg.toFixed(2)) }
    : { variant_reports: newCount, variant_avg_score: parseFloat(newAvg.toFixed(2)) };

  // Determine winner if we have enough data (min 10 reports per variant)
  if (experiment.control_reports >= 10 && experiment.variant_reports >= 10) {
    const controlScore = isControl ? newAvg : experiment.control_avg_score;
    const variantScore = isControl ? experiment.variant_avg_score : newAvg;
    
    if (controlScore && variantScore) {
      const scoreDiff = Math.abs(controlScore - variantScore);
      
      // Need at least 5% improvement to declare winner
      if (scoreDiff / Math.max(controlScore, variantScore) >= 0.05) {
        updates.winner = controlScore > variantScore ? 'control' : 'variant';
        updates.status = 'completed';
        updates.completed_at = new Date().toISOString();
      } else if (newCount >= 50) {
        // After 50 reports, if difference is <5%, it's inconclusive
        updates.winner = 'inconclusive';
        updates.status = 'completed';
        updates.completed_at = new Date().toISOString();
      }
    }
  }

  await supabaseClient
    .from('prompt_experiments')
    .update(updates)
    .eq('id', experimentId);
}
