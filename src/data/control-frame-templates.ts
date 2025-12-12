/**
 * Lean Control Frame Templates - 90% smaller than original
 * Strict UK English enforcement with banned weasel words
 * 
 * @admin_path /admin/control-frames
 * @version 2.0
 */

// Token limits by detail level
export const TOKEN_LIMITS: Record<string, number> = {
  brief: 4096,
  balanced: 8192,
  comprehensive: 12288
};

// Lean templates - essential structure only
export const LEAN_TEMPLATES: Record<string, {
  sections: string[];
  charts: number;
  maxWords: number;
  maxTokens: number;
}> = {
  brief: {
    sections: ["intro", "summary_table", "key_metrics", "next_steps"],
    charts: 3,
    maxWords: 1000,
    maxTokens: 4096
  },
  balanced: {
    sections: ["intro", "summary_table", "identity", "pricing", "performance", "security", "next_steps"],
    charts: 6,
    maxWords: 2500,
    maxTokens: 8192
  },
  comprehensive: {
    sections: ["intro", "summary_table", "identity", "pricing", "performance", "reliability", "security", "compliance", "integration", "sentiment", "adoption", "next_steps"],
    charts: 10,
    maxWords: 4000,
    maxTokens: 12288
  }
};

// UK English language rules - strict enforcement
export const LANGUAGE_RULES = {
  locale: "en-GB",
  currency: "£",
  dateFormat: "DD/MM/YYYY",
  
  // Weasel words that weaken claims - NEVER use these
  bannedWeaselWords: [
    "may", "might", "could", "perhaps", "potentially",
    "up to", "approximately", "around", "some", "many",
    "various", "often", "typically", "generally", "usually",
    "possibly", "likely", "unlikely", "sometimes", "frequently",
    "tends to", "seems to", "appears to", "in some cases",
    "it is believed", "it is thought", "arguably", "presumably"
  ],
  
  // UK spelling requirements
  spellingRules: {
    colour: "not color",
    organisation: "not organization",
    behaviour: "not behavior",
    analyse: "not analyze",
    optimise: "not optimize",
    recognise: "not recognize",
    licence: "noun (license is verb)",
    programme: "not program (unless code)",
    centre: "not center",
    favour: "not favor",
    honour: "not honor",
    labour: "not labor",
    realise: "not realize",
    specialise: "not specialize",
    customise: "not customize",
    categorise: "not categorize",
    prioritise: "not prioritize",
    summarise: "not summarize"
  },
  
  // Analyst firms to never mention
  bannedFirms: ["Gartner", "Forrester", "IDC", "451 Research", "Ovum", "Yankee Group"]
};

// Report type focus - single line directives
export const REPORT_TYPE_FOCUS: Record<string, string> = {
  technology: "Analyse technical architecture, performance benchmarks, and implementation requirements. State capabilities directly.",
  vendor: "Evaluate pricing, support quality, and total cost of ownership. Use specific figures and facts.",
  comparison: "Compare solutions directly across features, pricing, and performance. Include TechFitMap and ValueMap components.",
  practice: "Document proven implementation patterns and actionable recommendations. Be prescriptive, not suggestive."
};

// Build lean control frame for API calls
export function buildLeanControlFrame(detailLevel: string, reportType: string): Record<string, unknown> {
  const template = LEAN_TEMPLATES[detailLevel] || LEAN_TEMPLATES.balanced;
  
  return {
    format: "thesys_component_tree",
    sections: template.sections,
    charts: template.charts,
    maxWords: template.maxWords,
    locale: "en-GB",
    currency: "£",
    bannedTerms: LANGUAGE_RULES.bannedFirms,
    bannedWeaselWords: LANGUAGE_RULES.bannedWeaselWords.slice(0, 10) // Top 10 only to save tokens
  };
}

// Generate lean system prompt (~800 chars)
export function buildLeanSystemPrompt(
  reportType: string,
  subject: string,
  detailLevel: string
): string {
  const template = LEAN_TEMPLATES[detailLevel] || LEAN_TEMPLATES.balanced;
  const focus = REPORT_TYPE_FOCUS[reportType] || REPORT_TYPE_FOCUS.technology;
  
  return `You are a technical analyst. Write in strict UK English.

REPORT: ${reportType} analysis of "${subject}"
OUTPUT: Valid JSON (Thesys component tree)
CHARTS: ${template.charts} charts (RadarChartV2, BarChartV2, LineChartV2, PieChartV2)
SECTIONS: ${template.sections.join(", ")}
MAX WORDS: ${template.maxWords}

UK ENGLISH (mandatory):
- colour, organisation, behaviour, analyse, optimise, recognise
- Currency: £ (GBP), Dates: DD/MM/YYYY
- Numbers: K/M notation (£25K, 1.5M users)

BANNED WEASEL WORDS (never use):
may, might, could, perhaps, potentially, up to, approximately, around, some, many, various, often, typically, generally, usually

Write with certainty. State facts directly. No hedging.

FORBIDDEN:
- Fictional case studies or customer names
- Analyst firms (Gartner, Forrester, IDC)
- Placeholder text

FOCUS: ${focus}`;
}

// Get max tokens for detail level
export function getMaxTokensForDetailLevel(detailLevel: string): number {
  return TOKEN_LIMITS[detailLevel] || TOKEN_LIMITS.balanced;
}

// Legacy exports for backwards compatibility
export const AGILE_ROLLOUT_TEMPLATE = {
  name: "Agile Rollout Plan Template",
  description: "Sprint-based delivery plan",
  version: "2.0",
  report_type: "practice_agile_rollout",
  content: JSON.stringify({
    format: "thesys_component_tree",
    sections: ["overview", "sprints", "risks", "metrics"]
  })
};

export const DETAIL_LEVEL_TEMPLATES = Object.entries(LEAN_TEMPLATES).map(([level, config]) => ({
  name: `${level.charAt(0).toUpperCase() + level.slice(1)} Report Template`,
  description: `${level} detail level report`,
  version: "2.0",
  detail_level: level,
  content: JSON.stringify({
    format: "thesys_component_tree",
    ...config,
    locale: "en-GB",
    currency: "£",
    bannedWeaselWords: LANGUAGE_RULES.bannedWeaselWords.slice(0, 10)
  })
}));
