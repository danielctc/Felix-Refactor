-- Create Technology Evaluation - Comprehensive control frame template
INSERT INTO control_frame_templates (
  name, 
  description, 
  detail_level, 
  content, 
  is_active,
  version
) VALUES (
  'Technology Evaluation - Comprehensive',
  'Comprehensive technology report with extensive visual charts, capability analysis, and ecosystem details',
  'comprehensive',
  '{
    "format": "thesys_component_tree",
    "output_instructions": "Generate a comprehensive technology evaluation report with EXTENSIVE VISUAL CHARTS. Focus on data visualization over text.",
    "report_structure": {
      "format": "technology_evaluation",
      "visual_density": "maximum",
      "chart_count_requirement": "8-12 large charts minimum"
    },
    "visualization_requirements": {
      "priority": "critical",
      "chart_types_required": [
        "RadarChart V2 for multi-dimensional capability comparisons (2-3 charts)",
        "BarChart V2 for feature/cost breakdowns (2-3 charts)", 
        "LineChart V2 for adoption trends and growth (1-2 charts)",
        "PieChart V2 for market share and distributions (1-2 charts)"
      ],
      "chart_specifications": {
        "radar_charts": {
          "count": 2,
          "dimensions": ["Capabilities", "Maturity Assessment", "Technology Stack Comparison"],
          "data_points": "5-8 dimensions per chart",
          "format": "V2 with labels array and series array"
        },
        "bar_charts": {
          "count": 3,
          "types": ["Cost Breakdown", "Feature Comparison", "Performance Metrics"],
          "data_points": "4-6 categories per chart",
          "format": "V2 with labels array and series array"
        },
        "line_charts": {
          "count": 2,
          "types": ["Adoption Trends", "Growth Trajectory", "Version Timeline"],
          "data_points": "6-12 time points per chart",
          "format": "V2 with labels array and series array"
        },
        "pie_charts": {
          "count": 1,
          "types": ["Market Share", "Usage Distribution", "Component Breakdown"],
          "format": "V2 with labels array and series array"
        }
      }
    },
    "content_sections": {
      "executive_summary": true,
      "capabilities_analysis": true,
      "technical_architecture": true,
      "cost_analysis": true,
      "vendor_analysis": true,
      "ecosystem_integrations": true,
      "security_assessment": true,
      "implementation_roadmap": true,
      "demo_availability": true
    },
    "quality_gates": {
      "minimum_charts": 8,
      "chart_variety": "Must include all 4 types (Radar, Bar, Line, Pie)",
      "cite_all_quotes": true,
      "no_hallucinations": true
    }
  }',
  true,
  1
) ON CONFLICT DO NOTHING;