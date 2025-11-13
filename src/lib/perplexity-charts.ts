import { supabase } from "@/integrations/supabase/client";

export interface TechFitData {
  vendors: Array<{
    vendor: string;
    x: number;
    y: number;
  }>;
  xLabel: string;
  yLabel: string;
}

export interface SignalCurveData {
  points: Array<{
    period: string;
    expectation: number;
  }>;
  theme: string;
}

export interface ValueMapData {
  options: Array<{
    option: string;
    ease: number;
    impact: number;
    traction: number;
  }>;
}

export interface CapabilityLadderData {
  capabilities: Array<{
    capability: string;
    level: number;
    description: string;
  }>;
  title: string;
}

export interface FeaturePriorityData {
  features: Array<{
    feature: string;
    importance: number;
    delight: number;
  }>;
}

export interface SignalHorizonData {
  signals: Array<{
    signal: string;
    momentum: number;
    curiosity: number;
  }>;
}

/**
 * Analyse vendors using Perplexity AI for TechFit mapping
 */
export async function analyseTechFit(
  vendors: string[],
  context?: string
): Promise<TechFitData> {
  const { data, error } = await supabase.functions.invoke("analyze-techfit", {
    body: { vendors, context },
  });

  if (error) throw new Error(`TechFit analysis failed: ${error.message}`);
  if (!data || !data.vendors) throw new Error("Invalid TechFit response");

  return {
    vendors: data.vendors.map((v: any) => ({
      vendor: v.vendor || v.name,
      x: v.customerProof || v.customer_proof || 0,
      y: v.executionStrength || v.execution_strength || 0,
    })),
    xLabel: data.xLabel || data.axis?.x_label || "Customer proof",
    yLabel: data.yLabel || data.axis?.y_label || "Execution",
  };
}

/**
 * Analyse technology theme expectation changes over time
 */
export async function analyseSignalCurve(
  theme: string,
  region: string = "Global",
  timeWindow: string = "5"
): Promise<SignalCurveData> {
  const { data, error } = await supabase.functions.invoke("analyze-signal-curve", {
    body: { theme, region, timeWindow },
  });

  if (error) throw new Error(`Signal curve analysis failed: ${error.message}`);
  if (!data || !data.points) throw new Error("Invalid signal curve response");

  return {
    points: data.points,
    theme: data.theme,
  };
}

/**
 * Analyse strategic options on ease, impact, and traction
 */
export async function analyseValueMap(
  options: string[],
  context?: string
): Promise<ValueMapData> {
  const { data, error } = await supabase.functions.invoke("analyze-value-map", {
    body: { options, context },
  });

  if (error) throw new Error(`Value map analysis failed: ${error.message}`);
  if (!data || !data.options) throw new Error("Invalid value map response");

  return { options: data.options };
}

/**
 * Analyse capability maturity levels
 */
export async function analyseCapabilityLadder(
  capabilities: string[],
  context?: string
): Promise<CapabilityLadderData> {
  const { data, error } = await supabase.functions.invoke("analyze-capability-ladder", {
    body: { capabilities, context },
  });

  if (error) throw new Error(`Capability analysis failed: ${error.message}`);
  if (!data || !data.capabilities) throw new Error("Invalid capability ladder response");

  return {
    capabilities: data.capabilities,
    title: data.title,
  };
}

/**
 * Analyse features on importance and user delight
 */
export async function analyseFeaturePriority(
  features: string[],
  context?: string
): Promise<FeaturePriorityData> {
  const { data, error } = await supabase.functions.invoke("analyze-feature-priority", {
    body: { features, context },
  });

  if (error) throw new Error(`Feature priority analysis failed: ${error.message}`);
  if (!data || !data.features) throw new Error("Invalid feature priority response");

  return { features: data.features };
}

/**
 * Analyse emerging signals on social momentum and AI curiosity
 */
export async function analyseSignalHorizon(
  signals: string[],
  context?: string
): Promise<SignalHorizonData> {
  const { data, error } = await supabase.functions.invoke("analyze-signal-horizon", {
    body: { signals, context },
  });

  if (error) throw new Error(`Signal horizon analysis failed: ${error.message}`);
  if (!data || !data.signals) throw new Error("Invalid signal horizon response");

  return { signals: data.signals };
}

/**
 * Get chart data based on chart type and parameters
 */
export async function getPerplexityChartData(
  chartType: 'tech-fit-map' | 'signal-curve' | 'value-map' | 'capability-ladder' | 'feature-priority-grid' | 'signal-horizon',
  params: {
    items?: string[];
    theme?: string;
    region?: string;
    timeWindow?: string;
    context?: string;
  }
): Promise<any> {
  switch (chartType) {
    case 'tech-fit-map':
      if (!params.items || params.items.length === 0) {
        throw new Error("Vendors list is required for TechFit map");
      }
      return analyseTechFit(params.items, params.context);

    case 'signal-curve':
      if (!params.theme) {
        throw new Error("Theme is required for Signal Curve");
      }
      return analyseSignalCurve(params.theme, params.region, params.timeWindow);

    case 'value-map':
      if (!params.items || params.items.length === 0) {
        throw new Error("Options list is required for Value Map");
      }
      return analyseValueMap(params.items, params.context);

    case 'capability-ladder':
      if (!params.items || params.items.length === 0) {
        throw new Error("Capabilities list is required for Capability Ladder");
      }
      return analyseCapabilityLadder(params.items, params.context);

    case 'feature-priority-grid':
      if (!params.items || params.items.length === 0) {
        throw new Error("Features list is required for Feature Priority Grid");
      }
      return analyseFeaturePriority(params.items, params.context);

    case 'signal-horizon':
      if (!params.items || params.items.length === 0) {
        throw new Error("Signals list is required for Signal Horizon");
      }
      return analyseSignalHorizon(params.items, params.context);

    default:
      throw new Error(`Unknown chart type: ${chartType}`);
  }
}
