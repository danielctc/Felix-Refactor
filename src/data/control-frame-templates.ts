/**
 * CONTROL FRAME TEMPLATES
 * 
 * These templates guide the AI's output structure for different report types.
 * Each template is clearly labeled for easy modification.
 * 
 * @admin_path /admin/control-frames
 * @related_prompts /admin/prompts (filter by practice_area)
 * @documentation https://docs.yourcompany.com/control-frames
 */

// === AGILE ROLLOUT PLAN TEMPLATE ===
// Used for generating sprint-based delivery plans for agile projects
// 
// @admin_view /admin/control-frames (search: "Agile Rollout")
// @paired_prompts /admin/prompts (practice_area="agile")
// @description Generates comprehensive agile delivery plans with sprint breakdown
export const AGILE_ROLLOUT_TEMPLATE = {
  name: "Agile Rollout Plan Template",
  description: "Sprint-based delivery plan with milestones, risks, and resource estimates",
  version: "1.0",
  report_type: "practice_agile_rollout",
  content: JSON.stringify({
    format: "thesys_component_tree",
    report_type: "practice_agile_rollout",
    output_instructions: "Generate a comprehensive agile delivery plan with sprint-by-sprint breakdown, milestones, risks, and metrics.",
    
    layout: {
      sections_order: [
        "executive_summary",
        "project_overview",
        "rollout_phases",
        "sprint_plan",
        "milestones_gates",
        "risks_mitigations",
        "success_metrics",
        "resource_estimate",
        "timeline_visualization",
        "adoption_curve"
      ]
    },
    
    // Modify these to change sprint configuration per depth level
    sprint_configuration: {
      brief: { 
        sprint_length_weeks: 2, 
        max_sprints: 2, 
        detail_level: "high_level_only" 
      },
      balanced: { 
        sprint_length_weeks: 2, 
        max_sprints: 6, 
        detail_level: "sprint_goals_deliverables" 
      },
      comprehensive: { 
        sprint_length_weeks: 1, 
        max_sprints: 12, 
        detail_level: "full_backlog_with_tasks" 
      }
    },
    
    // Modify these to change required component types
    required_components: {
      executive_summary: {
        component: "TextContent",
        max_words: 150,
        format: "3-4 concise sentences covering: goal, approach, timeline, key risks"
      },
      rollout_phases: {
        component: "List",
        phases: ["Prepare", "Pilot", "Scale", "Stabilize"],
        structure: ["phase_name", "duration_weeks", "key_activities", "exit_criteria"]
      },
      sprint_plan: {
        component: "Table",
        columns: ["Sprint #", "Start Date", "End Date", "Sprint Goal", "Key Deliverables", "Owner"],
        min_rows: "based on depth and timeline"
      },
      risks_mitigations: {
        component: "Table",
        columns: ["Risk ID", "Description", "Impact (H/M/L)", "Mitigation Strategy", "Owner", "Confidence %"],
        min_rows: 5
      },
      success_metrics: {
        component: "MiniCardBlock",
        min_cards: 6,
        metrics: ["user_onboard_rate", "deployment_frequency", "lead_time", "mttr", "team_velocity", "adoption_rate"]
      },
      timeline_visualization: {
        component: "BarChartV2",
        type: "gantt_style",
        title: "Project Timeline & Milestones"
      },
      adoption_curve: {
        component: "LineChartV2",
        title: "Projected User Adoption Over Time",
        x_axis: "weeks",
        y_axis: "users or %"
      }
    },
    
    // Modify these formatting rules as needed
    content_requirements: {
      date_format: "DD/MM/YYYY",
      currency: "£ GBP",
      sprint_estimation: "Calculate sprint count by dividing timeline by sprint_length, round up",
      responsible_roles: "Map each deliverable to a team role (PM, DevOps, Security, Support, etc.)",
      gates: "Define clear exit criteria for each phase using SMART criteria"
    },
    
    // Modify these validation rules
    validation_rules: {
      sprint_count_limits: { brief: 2, balanced: 6, comprehensive: 12 },
      min_milestones: 3,
      min_risks: 5,
      min_metrics: 6,
      date_logic: "end_date must be after start_date; sprint dates must not overlap"
    }
  }, null, 2)
};

// Control frame templates for different detail levels with explicit Thesys format instructions
export const DETAIL_LEVEL_TEMPLATES = [
  {
    name: "Brief Report Template",
    description: "Quick overview with key insights - optimised for speed and conciseness",
    version: "1.0",
    detail_level: "brief",
    content: JSON.stringify({
      format: "thesys_component_tree",
      output_instructions: "Generate a JSON component tree using Thesys components. Start with a Card wrapper containing Header and child components.",
      metric_record_shape: {
        description: "All metrics should follow this standardized structure",
        schema: {
          key: "string (e.g., 'pricing_per_user_gbp')",
          label: "string (e.g., 'Price per user')",
          value: "number | string",
          unit: "string (e.g., '£/user/month', '%', 'ms')",
          scope: "string (e.g., 'tier:E3, region:UK')",
          method: "measured | declared | estimated",
          source_url: "string (URL to source)",
          collected_at: "ISO 8601 date string",
          confidence: "number (0.0 to 1.0)"
        }
      },
      section_order: ["intro", "summary_table", "identity", "pricing_costs", "performance", "security", "compliance_data_protection", "sentiment_adoption_signals", "next_steps"],
      theme_hooks: {
        description: "HSL color tokens for both light and dark modes",
        light: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%"],
          surface: "0 0% 100%",
          panel: "0 0% 98%",
          border: "214 32% 91%",
          textPrimary: "222 47% 11%",
          textMuted: "215 16% 47%",
          gridline: "214 32% 91%"
        },
        dark: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%"],
          surface: "222 47% 11%",
          panel: "217 33% 17%",
          border: "217 33% 25%",
          textPrimary: "210 40% 98%",
          textMuted: "215 20% 65%",
          gridline: "217 33% 25%"
        },
        units: ["£", "%", "K", "M", "ms", "GB", "TB", "gCO₂/kWh"]
      },
      data_requirements: {
        required_blocks: ["identity", "pricing_costs", "key_metrics"],
        optional_blocks: ["scope_adoption", "performance", "security", "social_sentiment"],
        collection_priority: "Speed over depth - use existing context, minimal web searches"
      },
      banned_terms: {
        "Gartner": "industry analyst reports",
        "Forrester": "market research firms",
        "IDC": "technology research firms",
        "451 Research": "analyst insights"
      },
      term_replacement_instructions: "CRITICAL: Replace all specific analyst firm names with generic alternatives. Never mention Gartner, Forrester, IDC, or 451 Research by name.",
      required_structure: {
        root: "Card component with children array",
        header: "Header component with title and subtitle props",
        kpis: "MiniCardBlock containing 3-4 MiniCard components",
        charts: "Minimum 2 charts using BarChartV2 or LineChartV2",
        sections: "SectionBlock with 2-3 collapsible sections"
      },
      chart_format: {
        component: "BarChartV2 | LineChartV2 | PieChartV2",
        props: {
          title: "string",
          chartData: {
            data: {
              labels: ["string array"],
              series: [
                { category: "string", values: ["number array"] }
              ]
            }
          }
        }
      },
      example_structure: {
        component: {
          component: "Card",
          props: {
            children: [
              {
                component: "Header",
                props: {
                  title: "Report Title",
                  subtitle: "Brief description"
                }
              },
              {
                component: "MiniCardBlock",
                props: {
                  children: [
                    {
                      component: "MiniCard",
                      props: {
                        icon: { name: "trending-up" },
                        title: "KPI Name",
                        value: "100",
                        text: "Description"
                      }
                    }
                  ]
                }
              },
              {
                component: "BarChartV2",
                props: {
                  title: "Performance Metrics",
                  chartData: {
                    data: {
                      labels: ["Q1", "Q2", "Q3", "Q4"],
                      series: [
                        { category: "Revenue", values: [100, 120, 110, 130] }
                      ]
                    }
                  }
                }
              }
            ]
          }
        }
      },
      forbidden_components: {
        interactive_elements: ["Form", "Input", "Select", "RadioGroup", "Checkbox", "Textarea", "DatePicker", "TimePicker", "FileUpload", "Slider", "Switch", "Toggle", "Button (except in ButtonGroup)"],
        reason: "Reports must be read-only displays. No user input or form submission allowed."
      },
      content_guidelines: [
        "Keep total content under 1000 words",
        "Focus on 3-5 critical insights using standardized metrics",
        "All metrics must follow the metric_record_shape schema",
        "Use bullet points and concise language",
        "Include 2-3 visualizations maximum with light/dark theme support",
        "Prioritize actionable recommendations",
        "Currency: Always use £ (GBP) with VAT flag where applicable",
        "Units: Prefer K/M notation for large numbers, ms for latency, GB/TB for storage"
      ]
    }, null, 2),
  },
  {
    name: "Balanced Report Template",
    description: "Comprehensive analysis with moderate depth - suitable for most use cases",
    version: "1.0",
    detail_level: "balanced",
    content: JSON.stringify({
      format: "thesys_component_tree",
      output_instructions: "Generate a comprehensive JSON component tree with multiple sections, charts, and data visualizations using Thesys components.",
      metric_record_shape: {
        description: "All metrics must follow this standardized structure for consistency",
        schema: {
          key: "string (snake_case identifier)",
          label: "string (human-readable)",
          value: "number | string",
          unit: "string (£, %, ms, GB, etc.)",
          scope: "string (tier/region/deployment context)",
          method: "measured | declared | estimated",
          source_url: "string (URL to evidence)",
          collected_at: "ISO 8601 date",
          confidence: "number (0.0-1.0)"
        }
      },
      section_order: ["intro", "summary_table", "key_diffs", "skills_radar", "identity", "pricing_costs", "performance", "reliability_recovery", "security", "compliance_data_protection", "integration_apis", "sentiment_adoption_signals", "cost_table", "adoption", "next_steps"],
      theme_hooks: {
        description: "HSL color tokens for both light and dark modes - override in control frame",
        light: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%", "173 80% 40%"],
          surface: "0 0% 100%",
          panel: "0 0% 98%",
          border: "214 32% 91%",
          textPrimary: "222 47% 11%",
          textMuted: "215 16% 47%",
          gridline: "214 32% 91%"
        },
        dark: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%", "173 80% 40%"],
          surface: "222 47% 11%",
          panel: "217 33% 17%",
          border: "217 33% 25%",
          textPrimary: "210 40% 98%",
          textMuted: "215 20% 65%",
          gridline: "217 33% 25%"
        },
        units: ["£", "%", "K", "M", "ms", "GB", "TB", "h", "days"]
      },
      data_requirements: {
        required_blocks: [
          "identity",
          "pricing_costs",
          "architecture_delivery",
          "performance",
          "security",
          "compliance_data_protection",
          "integration_apis",
          "sentiment_adoption_signals"
        ],
        optional_blocks: [
          "scope_adoption",
          "system_requirements",
          "reliability_recovery",
          "scalability",
          "observability",
          "vendor_health",
          "alternatives_complements"
        ],
        collection_instructions: "Balance depth and breadth. Include Reddit sentiment, anonymized analyst insights, and demo availability evidence."
      },
      banned_terms: {
        "Gartner": "leading industry analyst reports",
        "Forrester": "market research analysts",
        "IDC": "technology research firms",
        "451 Research": "analyst insights"
      },
      term_replacement_instructions: "MANDATORY: All analyst firm names must be replaced with generic alternatives. Use 'industry analyst reports' or 'market research firms' instead of specific names.",
      required_structure: {
        root: "Card component with extensive children array",
        header: "Detailed Header with title and subtitle",
        kpis: "MiniCardBlock with 6-8 MiniCard components showing key metrics",
        charts: "Minimum 4 charts using various types (Bar, Line, Pie, Radar)",
        sections: "Multiple SectionBlock components with detailed accordion content",
        lists: "List and ListBlock components for structured information"
      },
      chart_types_required: ["BarChartV2", "LineChartV2", "PieChartV2", "RadarChartV2"],
      chart_format: {
        component: "BarChartV2 | LineChartV2 | PieChartV2 | RadarChartV2",
        props: {
          title: "string",
          xAxisLabel: "string (optional)",
          yAxisLabel: "string (optional)",
          chartData: {
            header: {
              component: "InlineHeader",
              props: {
                heading: "Chart title",
                description: "Chart description"
              }
            },
            data: {
              labels: ["Array of x-axis labels"],
              series: [
                {
                  category: "Series name",
                  values: ["Array of numbers matching labels length"]
                }
              ]
            }
          }
        }
      },
      component_examples: {
        mini_card: {
          component: "MiniCard",
          props: {
            icon: { name: "trending-up" },
            title: "Metric Name",
            value: "42%",
            text: "Detailed description of the metric"
          }
        },
        section_block: {
          component: "SectionBlock",
          props: {
            sections: [
              {
                trigger: "Section Title",
                value: "section-1",
                content: [
                  {
                    component: "TextContent",
                    props: {
                      textMarkdown: "## Markdown content here"
                    }
                  }
                ]
              }
            ]
          }
        },
        bar_chart: {
          component: "BarChartV2",
          props: {
            title: "Market Share Analysis",
            variant: "grouped",
            xAxisLabel: "Companies",
            yAxisLabel: "Market Share (%)",
            chartData: {
              data: {
                labels: ["Company A", "Company B", "Company C"],
                series: [
                  { category: "2023", values: [35, 28, 22] },
                  { category: "2024", values: [38, 30, 25] }
                ]
              }
            }
          }
        }
      },
      forbidden_components: {
        interactive_elements: ["Form", "Input", "Select", "RadioGroup", "Checkbox", "Textarea", "DatePicker", "TimePicker", "FileUpload", "Slider", "Switch", "Toggle", "Button (except in ButtonGroup)"],
        reason: "Reports must be read-only displays. No user input or form submission allowed."
      },
      content_guidelines: [
        "Aim for 2000-3000 words total",
        "Balance quantitative data with qualitative insights",
        "ALL metrics MUST follow metric_record_shape with source URLs and confidence scores",
        "Include 4-6 diverse visualizations with proper light/dark theme tokens",
        "Provide context for technical concepts",
        "Connect insights to business implications",
        "Use proper chart data format with labels and series arrays",
        "Currency: Exclusively £ (GBP), include VAT status where relevant",
        "Performance: Report p50/p95 latency in ms, throughput in req/s",
        "Storage: Use GB/TB with IOPS where applicable",
        "Dates: ISO 8601 format for all timestamps",
        "UK-specific: Include UK office locations, support hours in GMT/BST"
      ]
    }, null, 2),
  },
  {
    name: "Comprehensive Report Template",
    description: "Extensive deep-dive with maximum detail - for thorough analysis",
    version: "1.0",
    detail_level: "comprehensive",
    content: JSON.stringify({
      format: "thesys_component_tree",
      output_instructions: "Generate an extensive JSON component tree with comprehensive sections, multiple charts, detailed data visualizations, and rich content using all available Thesys components.",
      metric_record_shape: {
        description: "Strict metric structure - every metric must be validated against this schema",
        schema: {
          key: "string (snake_case, unique per report)",
          label: "string (display name)",
          value: "number | string (actual measurement)",
          unit: "string (£, %, K, M, ms, GB/TB, gCO₂/kWh)",
          scope: "string (deployment context: tier, region, size)",
          method: "measured | declared | estimated (data source type)",
          source_url: "string (must be accessible URL)",
          collected_at: "ISO 8601 date string (YYYY-MM-DD)",
          confidence: "number (0.0 to 1.0, based on source quality)"
        },
        examples: [
          {
            key: "pricing_per_user_gbp",
            label: "Price per user",
            value: 22.00,
            unit: "£/user/month",
            scope: "tier:E3, region:UK",
            method: "measured",
            source_url: "https://example.com/pricing",
            collected_at: "2025-11-05",
            confidence: 0.9
          }
        ]
      },
      section_order: ["intro", "summary_table", "key_diffs", "skills_radar", "identity", "scope_adoption", "pricing_costs", "architecture_delivery", "performance", "reliability_recovery", "security", "compliance_data_protection", "privacy_governance", "integration_apis", "observability", "scalability", "support", "vendor_health", "sustainability", "legal_contracts", "migration", "exit", "risks_dependencies", "alternatives_complements", "sentiment_adoption_signals", "charts_images", "cost_table", "next_steps"],
      theme_hooks: {
        description: "Comprehensive HSL theme tokens for both modes - these override default design system",
        light: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%", "173 80% 40%", "39 100% 50%", "280 100% 65%"],
          surface: "0 0% 100%",
          panel: "0 0% 98%",
          border: "214 32% 91%",
          textPrimary: "222 47% 11%",
          textMuted: "215 16% 47%",
          gridline: "214 32% 91%",
          success: "142 76% 36%",
          warning: "39 100% 50%",
          error: "0 84% 60%",
          info: "221 83% 53%"
        },
        dark: {
          series: ["221 83% 53%", "142 76% 36%", "24 100% 50%", "262 83% 58%", "173 80% 40%", "39 100% 50%", "280 100% 65%"],
          surface: "222 47% 11%",
          panel: "217 33% 17%",
          border: "217 33% 25%",
          textPrimary: "210 40% 98%",
          textMuted: "215 20% 65%",
          gridline: "217 33% 25%",
          success: "142 76% 36%",
          warning: "39 100% 50%",
          error: "0 84% 60%",
          info: "221 83% 53%"
        },
        units: ["£", "%", "K", "M", "ms", "GB", "TB", "gCO₂/kWh", "h", "days", "£/GB-month", "£/user/month", "req/s"]
      },
      data_requirements: {
        required_blocks: [
          "identity",
          "scope_adoption",
          "pricing_costs",
          "architecture_delivery",
          "system_requirements",
          "performance",
          "reliability_recovery",
          "security",
          "compliance_data_protection",
          "privacy_governance",
          "integration_apis",
          "observability",
          "automation_tooling",
          "scalability",
          "storage",
          "upgrades_lifecycle",
          "support",
          "vendor_health",
          "sustainability",
          "accessibility_i18n",
          "legal_contracts",
          "migration",
          "exit",
          "risks_dependencies",
          "alternatives_complements",
          "sentiment_adoption_signals",
          "charts_images"
        ],
        optional_blocks: ["training_content", "case_studies", "customer_testimonials"],
        collection_instructions: "Exhaustive research required. Collect Reddit comments (5-10 positive, 5-10 negative), GitHub stats, Stack Overflow activity, anonymized analyst insights, detailed pricing in £ with VAT flag, comprehensive system requirements, and all metrics following the standardized record shape."
      },
      banned_terms: {
        "Gartner": "leading industry analyst reports",
        "Forrester": "market research firms",  
        "IDC": "technology research firms",
        "451 Research": "analyst insights"
      },
      term_replacement_instructions: "STRICT REQUIREMENT: All analyst firm names MUST be replaced. Use generic terms like 'industry analyst reports', 'market research analysts', or 'technology research firms'. Never mention specific firm names.",
      required_structure: {
        root: "Card component with comprehensive children array",
        header: "Detailed Header with extensive title and subtitle",
        kpis: "Multiple MiniCardBlock components with 8-12 MiniCard components",
        charts: "Minimum 6-8 charts using all available types",
        sections: "Extensive SectionBlock components with detailed accordion sections",
        tables: "Table components for detailed data comparisons",
        lists: "Extensive use of List and ListBlock components",
        tags: "TagBlock components for categorization"
      },
      chart_types_required: ["BarChartV2", "LineChartV2", "PieChartV2", "RadarChartV2", "AreaChartV2"],
      chart_format: {
        component: "BarChartV2 | LineChartV2 | PieChartV2 | RadarChartV2 | AreaChartV2",
        props: {
          title: "string",
          xAxisLabel: "string (optional)",
          yAxisLabel: "string (optional)",
          variant: "grouped | stacked (for BarChartV2)",
          chartData: {
            header: {
              component: "InlineHeader",
              props: {
                heading: "Detailed chart title",
                description: "Comprehensive chart description"
              }
            },
            data: {
              labels: ["Comprehensive array of x-axis labels"],
              series: [
                {
                  category: "Series name",
                  values: ["Array of numbers with detailed data points"]
                }
              ]
            }
          }
        }
      },
      component_examples: {
        comprehensive_structure: {
          component: "Card",
          props: {
            children: [
              {
                component: "Header",
                props: {
                  title: "Comprehensive Report Title",
                  subtitle: "Detailed subtitle with context and scope"
                }
              },
              {
                component: "MiniCardBlock",
                props: {
                  children: [
                    {
                      component: "MiniCard",
                      props: {
                        icon: { name: "trending-up" },
                        title: "Key Performance Indicator",
                        value: "42%",
                        text: "Detailed metric description with context"
                      }
                    }
                  ]
                }
              },
              {
                component: "BarChartV2",
                props: {
                  title: "Detailed Market Analysis",
                  variant: "grouped",
                  xAxisLabel: "Market Segments",
                  yAxisLabel: "Market Share (%)",
                  chartData: {
                    header: {
                      component: "InlineHeader",
                      props: {
                        heading: "Market Share Trends",
                        description: "Comprehensive analysis of market dynamics"
                      }
                    },
                    data: {
                      labels: ["Segment A", "Segment B", "Segment C", "Segment D"],
                      series: [
                        { category: "2022", values: [30, 25, 22, 23] },
                        { category: "2023", values: [32, 27, 24, 17] },
                        { category: "2024", values: [35, 28, 25, 12] }
                      ]
                    }
                  }
                }
              },
              {
                component: "LineChartV2",
                props: {
                  title: "Revenue Trends",
                  xAxisLabel: "Months",
                  yAxisLabel: "Revenue ($M)",
                  chartData: {
                    data: {
                      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
                      series: [
                        { category: "Revenue", values: [100, 120, 110, 130, 125, 140] },
                        { category: "Costs", values: [80, 85, 82, 88, 87, 92] }
                      ]
                    }
                  }
                }
              },
              {
                component: "SectionBlock",
                props: {
                  sections: [
                    {
                      trigger: "Detailed Analysis Section",
                      value: "analysis-1",
                      content: [
                        {
                          component: "TextContent",
                          props: {
                            textMarkdown: "## Comprehensive markdown analysis here\n\n- Detailed point 1\n- Detailed point 2"
                          }
                        },
                        {
                          component: "Table",
                          props: {
                            headers: ["Metric", "Value", "Change"],
                            rows: [
                              ["Revenue", "$100M", "+20%"],
                              ["Customers", "50K", "+15%"]
                            ]
                          }
                        }
                      ]
                    }
                  ]
                }
              }
            ]
          }
        }
      },
      forbidden_components: {
        interactive_elements: ["Form", "Input", "Select", "RadioGroup", "Checkbox", "Textarea", "DatePicker", "TimePicker", "FileUpload", "Slider", "Switch", "Toggle", "Button (except in ButtonGroup)"],
        reason: "Reports must be read-only displays. No user input or form submission allowed."
      },
      content_guidelines: [
        "Target 4000-6000 words for exhaustive coverage",
        "Include extensive data analysis with 8-12 visualizations",
        "STRICT: Every metric MUST use metric_record_shape with complete metadata",
        "Include method (measured/declared/estimated) and confidence score for ALL data points",
        "Use all available chart types for diverse insights with theme_hooks for styling",
        "Provide multiple MiniCardBlocks with comprehensive KPIs",
        "Include detailed SectionBlocks with rich content",
        "Add Table components for detailed comparisons",
        "Use List and ListBlock extensively",
        "Include TagBlock for categorization",
        "Ensure proper chart format with labels and series matching theme tokens",
        "Cross-reference findings across sources",
        "Document methodology and data sources with URLs",
        "Currency: £ (GBP) only, include TCO calculations with VAT",
        "Security: Include KEV/CVE counts, MTTR in hours/days",
        "Compliance: List ISO 27001, SOC 2, Cyber Essentials Plus status",
        "Performance: p50/p95 latency (ms), throughput (req/s), cold start (s)",
        "Sustainability: Carbon intensity (gCO₂/kWh) for UK regions",
        "Support: UK contact details, hours in GMT/BST, response SLA",
        "Migration: Time estimates per 100 users, downtime windows in minutes",
        "Exit: Export time per 1TB with tooling options (CLI/API/UI)"
      ]
    }, null, 2),
  }
];
