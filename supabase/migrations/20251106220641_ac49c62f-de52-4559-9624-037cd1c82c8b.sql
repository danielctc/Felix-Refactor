-- Update comparison control frame to include pricing, complementary software, open source info, and CVE stats
UPDATE control_frame_templates
SET content = (content::jsonb || '{
  "data_requirements": {
    "pricing": {
      "currency": "GBP",
      "include_tco": true,
      "include_estimated_pricing": true,
      "timeframes": ["monthly", "annual", "3-year"],
      "pricing_tiers": true,
      "volume_discounts": true,
      "hidden_costs": true
    },
    "open_source": {
      "license_type": true,
      "github_stats": true,
      "contributor_count": true,
      "fork_count": true,
      "commit_frequency": true,
      "issue_response_time": true,
      "commercial_support": true,
      "enterprise_features": true
    },
    "security": {
      "compliance_comparison": true,
      "certifications": true,
      "vulnerability_data": true,
      "cve_statistics": {
        "enabled": true,
        "include_total_cves": true,
        "include_critical_cves": true,
        "include_high_severity": true,
        "include_patching_speed": true,
        "include_kev_status": true,
        "time_to_patch_avg": true
      }
    },
    "performance": {
      "benchmarks": true,
      "latency_metrics": true,
      "scalability_limits": true
    }
  },
  "ecosystem_analysis": {
    "complementary_software": {
      "enabled": true,
      "include_integrations": true,
      "include_plugins": true,
      "include_extensions": true,
      "include_marketplace": true
    },
    "ecosystem_maturity": {
      "partner_count": true,
      "third_party_tools": true,
      "community_projects": true,
      "consulting_availability": true
    },
    "vendor_lock_in": {
      "migration_difficulty": true,
      "data_portability": true,
      "api_compatibility": true,
      "alternative_paths": true
    }
  }
}'::jsonb)::text
WHERE name = 'Comparison Report - Comprehensive'
  AND detail_level = 'comprehensive';