-- Create comparison report control frame template
INSERT INTO control_frame_templates (
  name,
  version,
  detail_level,
  description,
  is_active,
  rube_required,
  enable_rube_fallback,
  max_rube_insights,
  content
) VALUES (
  'Comparison Report - Comprehensive',
  'v2.0',
  'comprehensive',
  'Comprehensive comparison report template with social sentiment, community signals, and head-to-head analysis',
  true,
  false,
  true,
  10,
  '{
    "report_structure": {
      "format": "comparison",
      "layout": "side-by-side",
      "comparison_framework": "head_to_head",
      "visual_density": "high"
    },
    "social_intelligence": {
      "priority": "critical",
      "required_sources": [
        "reddit",
        "hackernews", 
        "twitter",
        "github",
        "stackoverflow"
      ],
      "sentiment_analysis": {
        "enabled": true,
        "include_quotes": true,
        "min_quotes_per_entity": 3,
        "quote_types": ["positive", "negative", "neutral", "critical"],
        "time_range": "{{timeframe}} days"
      },
      "community_metrics": {
        "github_stars": true,
        "stackoverflow_questions": true,
        "reddit_mentions": true,
        "hn_discussions": true,
        "trending_analysis": true
      }
    },
    "comparison_dimensions": {
      "entities": "{{entities}}",
      "dimensions": "{{dimensions}}",
      "weight_preferences": "{{comparison_weights}}",
      "scoring_method": "weighted_aggregate"
    },
    "visualization_requirements": {
      "comparison_tables": {
        "enabled": true,
        "highlight_differences": true,
        "include_winner_indicators": true,
        "format": "ComparisonGrid"
      },
      "charts": {
        "target_count": "{{chartDensity}}",
        "types": [
          "RadarChartV2",
          "BarChartV2", 
          "PieChartV2",
          "LineChartV2"
        ],
        "comparison_specific": [
          {
            "type": "RadarChartV2",
            "title": "Head-to-Head Feature Comparison",
            "dimensions": "{{dimensions}}",
            "required": true
          },
          {
            "type": "PieChartV2",
            "title": "Sentiment Distribution",
            "data": "social_sentiment_scores",
            "required": true
          },
          {
            "type": "BarChartV2",
            "title": "Community Activity Comparison",
            "metrics": ["github_stars", "stackoverflow_activity", "reddit_mentions"],
            "required": true
          }
        ]
      }
    },
    "content_sections": {
      "included": "{{included_sections}}",
      "comparison_summary": {
        "enabled": true,
        "format": "executive",
        "include_winner": true,
        "include_tradeoffs": true
      },
      "detailed_breakdowns": {
        "per_dimension": true,
        "include_evidence": true,
        "cite_sources": true
      }
    },
    "data_requirements": {
      "pricing": {
        "currency": "GBP",
        "include_tco": true,
        "timeframes": ["monthly", "annual", "3-year"]
      },
      "security": {
        "compliance_comparison": true,
        "certifications": true,
        "vulnerability_data": true
      },
      "performance": {
        "benchmarks": true,
        "latency_metrics": true,
        "scalability_limits": true
      }
    },
    "quality_gates": {
      "min_sources_per_claim": 2,
      "require_recent_data": true,
      "data_freshness_days": 90,
      "no_hallucinations": true,
      "cite_all_quotes": true
    },
    "output_format": {
      "theme_mode": "{{theme_mode}}",
      "audience": "{{audience}}",
      "tone": "{{tone}}",
      "language": "{{language}}"
    }
  }'::jsonb
) ON CONFLICT DO NOTHING;