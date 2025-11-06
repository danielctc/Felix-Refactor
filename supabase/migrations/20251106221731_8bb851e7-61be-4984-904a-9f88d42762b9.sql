-- Enhance comparison control frame with security charts, support visualizations, and complementary software
UPDATE control_frame_templates
SET content = (content::jsonb || '{
  "data_requirements": {
    "support_and_services": {
      "service_tiers": true,
      "support_channels": true,
      "response_time_sla": true,
      "coverage_hours": true,
      "professional_services": true,
      "training_programs": true,
      "account_management": true,
      "tier_pricing": true
    }
  },
  "ecosystem_analysis": {
    "complementary_software": {
      "enabled": true,
      "include_integrations": true,
      "include_plugins": true,
      "include_extensions": true,
      "include_marketplace": true,
      "certified_partners": true,
      "third_party_tools": true,
      "api_ecosystem": true,
      "categories": ["Integration Platforms", "Monitoring Tools", "Security Solutions", "Backup Solutions", "Management Tools", "Automation Tools", "Cloud Platforms"]
    }
  },
  "visualization_requirements": {
    "security_charts": {
      "cve_comparison_bar": {
        "enabled": true,
        "metrics": ["total_cves", "critical_cves", "high_severity_cves", "kev_count"],
        "chart_type": "bar",
        "description": "Compare CVE vulnerability counts across entities"
      },
      "patch_time_comparison": {
        "enabled": true,
        "metrics": ["average_patch_days", "critical_patch_days", "time_to_patch_90th_percentile"],
        "chart_type": "bar",
        "description": "Compare patch response times"
      },
      "security_score_radar": {
        "enabled": true,
        "dimensions": ["compliance", "vulnerability_management", "encryption", "access_control", "audit_capabilities"],
        "chart_type": "radar",
        "description": "Multi-dimensional security posture comparison"
      }
    },
    "support_charts": {
      "service_tier_comparison": {
        "enabled": true,
        "chart_type": "comparison_grid",
        "include_pricing": true,
        "features": ["24/7 support", "dedicated account manager", "SLA guarantees", "priority escalation", "onsite support", "training included"],
        "description": "Detailed service tier feature matrix"
      },
      "response_time_comparison": {
        "enabled": true,
        "chart_type": "bar",
        "severity_levels": ["critical", "high", "medium", "low"],
        "description": "Support response time by severity level"
      },
      "support_coverage": {
        "enabled": true,
        "chart_type": "bar",
        "metrics": ["hours_available", "global_coverage_score", "language_support_count", "channel_count"],
        "description": "Support availability and coverage metrics"
      }
    },
    "ecosystem_charts": {
      "complementary_software": {
        "enabled": true,
        "chart_type": "comparison_grid",
        "categories": ["Integration Platforms", "Monitoring Tools", "Security Solutions", "Backup Solutions", "Management Tools"],
        "description": "Compatible and complementary software ecosystem"
      }
    }
  }
}'::jsonb)::text
WHERE name = 'Comparison Report - Comprehensive'
  AND detail_level = 'comprehensive';