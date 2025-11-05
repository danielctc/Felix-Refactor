// Control frame templates for different detail levels with explicit Thesys format instructions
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
      format: "thesys_component_tree",
      output_instructions: "Generate a JSON component tree using Thesys components. Start with a Card wrapper containing Header and child components.",
      data_requirements: {
        required_blocks: ["demo_availability", "pricing_breakdown", "key_metrics"],
        optional_blocks: ["social_sentiment", "community_activity"],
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
      content_guidelines: [
        "Keep total content under 1000 words",
        "Focus on 3-5 critical insights",
        "Use bullet points and concise language",
        "Include 2-3 visualizations maximum",
        "Prioritize actionable recommendations"
      ]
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
      format: "thesys_component_tree",
      output_instructions: "Generate a comprehensive JSON component tree with multiple sections, charts, and data visualizations using Thesys components.",
      data_requirements: {
        required_blocks: [
          "demo_availability",
          "pricing_breakdown", 
          "social_sentiment",
          "key_metrics",
          "analyst_opinions"
        ],
        optional_blocks: ["community_activity", "customer_testimonials", "integration_ecosystem"],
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
      content_guidelines: [
        "Aim for 2000-3000 words total",
        "Balance quantitative data with qualitative insights",
        "Include 4-6 diverse visualizations",
        "Provide context for technical concepts",
        "Connect insights to business implications",
        "Use proper chart data format with labels and series arrays"
      ]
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
      format: "thesys_component_tree",
      output_instructions: "Generate an extensive JSON component tree with comprehensive sections, multiple charts, detailed data visualizations, and rich content using all available Thesys components.",
      data_requirements: {
        required_blocks: [
          "demo_availability",
          "pricing_breakdown",
          "social_sentiment",
          "analyst_opinions",
          "key_metrics",
          "security_compliance",
          "community_activity",
          "integration_ecosystem"
        ],
        optional_blocks: ["customer_testimonials", "case_studies", "technical_specifications"],
        collection_instructions: "Exhaustive research required. Collect Reddit comments (5-10 positive, 5-10 negative), GitHub stats, Stack Overflow activity, anonymized analyst insights, detailed pricing in £, and comprehensive demo availability evidence."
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
      content_guidelines: [
        "Target 4000-6000 words for exhaustive coverage",
        "Include extensive data analysis with 8-12 visualizations",
        "Use all available chart types for diverse insights",
        "Provide multiple MiniCardBlocks with comprehensive KPIs",
        "Include detailed SectionBlocks with rich content",
        "Add Table components for detailed comparisons",
        "Use List and ListBlock extensively",
        "Include TagBlock for categorization",
        "Ensure proper chart format with labels and series",
        "Cross-reference findings across sources",
        "Document methodology and data sources"
      ]
    }, null, 2),
  }
];
