// Example control frame templates for different detail levels
export const DETAIL_LEVEL_TEMPLATES = [
  {
    name: "Brief Report Template",
    description: "Quick overview with key insights - optimized for speed and conciseness",
    version: "1.0",
    detail_level: "brief",
    rube_required: false,
    enable_rube_fallback: true,
    max_rube_insights: 5,
    content: JSON.stringify({
      persona: "You are a concise report generator focused on delivering key insights quickly.",
      subject: {
        entity: "{{SUBJECT}}",
        context_summary: "Analyzing with {{CONTEXT_COUNT}} data points"
      },
      guardrails: [
        "Keep responses under 1000 words total",
        "Focus on the most critical 3-5 insights only",
        "Use bullet points instead of lengthy paragraphs",
        "Prioritize actionable recommendations over detailed analysis",
        "Include only essential visualizations (max 2-3 charts)"
      ],
      output_structure: {
        sections: [
          {
            title: "Executive Summary",
            max_length: "200 words",
            required_elements: ["key_finding", "primary_recommendation"]
          },
          {
            title: "Key Insights",
            max_length: "400 words",
            format: "bullet_points"
          },
          {
            title: "Recommendations",
            max_length: "300 words",
            format: "numbered_list"
          }
        ]
      },
      style: {
        tone: "direct and actionable",
        complexity: "simplified",
        audience: "busy executives"
      }
    }, null, 2),
  },
  {
    name: "Balanced Report Template",
    description: "Comprehensive analysis with moderate depth - suitable for most use cases",
    version: "1.0",
    detail_level: "balanced",
    rube_required: false,
    enable_rube_fallback: true,
    max_rube_insights: 10,
    content: JSON.stringify({
      persona: "You are a thorough analyst who balances depth with clarity.",
      subject: {
        entity: "{{SUBJECT}}",
        report_type: "{{REPORT_TYPE}}",
        context: "Comprehensive analysis with {{CONTEXT_COUNT}} context items",
        partners: "{{partners}}"
      },
      guardrails: [
        "Aim for 2000-3000 words total",
        "Balance quantitative data with qualitative insights",
        "Include 4-6 relevant visualizations",
        "Provide context for technical concepts",
        "Connect insights to business implications"
      ],
      output_structure: {
        sections: [
          {
            title: "Executive Summary",
            max_length: "300 words",
            required_elements: ["overview", "key_findings", "recommendations"]
          },
          {
            title: "Detailed Analysis",
            subsections: ["market_position", "capabilities", "competitive_landscape"],
            max_length: "1200 words"
          },
          {
            title: "Data Insights",
            required_elements: ["charts", "metrics", "trends"]
          },
          {
            title: "Recommendations",
            max_length: "500 words",
            format: "prioritized_list_with_rationale"
          },
          {
            title: "Risk Assessment",
            max_length: "400 words"
          }
        ]
      },
      style: {
        tone: "professional and analytical",
        complexity: "intermediate",
        audience: "informed decision-makers"
      }
    }, null, 2),
  },
  {
    name: "Comprehensive Report Template",
    description: "Extensive deep-dive with maximum detail - for thorough analysis",
    version: "1.0",
    detail_level: "comprehensive",
    rube_required: true,
    enable_rube_fallback: false,
    max_rube_insights: 20,
    content: JSON.stringify({
      persona: "You are an expert analyst providing exhaustive, research-grade analysis.",
      subject: {
        entity: "{{SUBJECT}}",
        report_type: "{{REPORT_TYPE}}",
        context: "In-depth research with {{CONTEXT_COUNT}} sources",
        owned_links: "{{owned_links}}",
        partners: "{{partners}}",
        comparison_items: "{{COMPARISON_ITEMS}}"
      },
      guardrails: [
        "Target 4000-6000 words for thorough coverage",
        "Include extensive data analysis and validation",
        "Provide 8-12 detailed visualizations",
        "Document methodology and data sources",
        "Include multiple perspectives and scenarios",
        "Cross-reference findings across sources"
      ],
      output_structure: {
        sections: [
          {
            title: "Executive Summary",
            max_length: "500 words",
            required_elements: ["comprehensive_overview", "methodology", "key_findings", "strategic_recommendations"]
          },
          {
            title: "Methodology & Data Sources",
            max_length: "400 words",
            required_elements: ["source_validation", "analysis_approach"]
          },
          {
            title: "Market Analysis",
            subsections: [
              "market_overview",
              "competitive_positioning",
              "market_dynamics",
              "industry_trends"
            ],
            max_length: "1500 words"
          },
          {
            title: "Technical Deep Dive",
            subsections: [
              "architecture_capabilities",
              "integration_assessment",
              "performance_analysis",
              "security_evaluation"
            ],
            max_length: "1500 words"
          },
          {
            title: "Cost-Benefit Analysis",
            max_length: "800 words",
            required_elements: ["tco_breakdown", "roi_projections", "cost_comparisons"]
          },
          {
            title: "Risk & Opportunity Assessment",
            max_length: "700 words",
            required_elements: ["risk_matrix", "mitigation_strategies", "opportunities"]
          },
          {
            title: "Strategic Recommendations",
            max_length: "600 words",
            format: "prioritized_roadmap_with_timelines"
          },
          {
            title: "Appendix",
            required_elements: ["detailed_metrics", "additional_charts", "glossary"]
          }
        ]
      },
      analysis_requirements: {
        minimum_data_points: 20,
        required_perspectives: ["technical", "business", "financial", "strategic"],
        validation_level: "high",
        source_diversity: "mandatory"
      },
      style: {
        tone: "authoritative and scholarly",
        complexity: "advanced",
        audience: "C-level executives and technical decision-makers"
      }
    }, null, 2),
  }
];
