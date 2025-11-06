import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { UseFormReturn } from "react-hook-form";
import { ComparisonReportFormValues } from "../schemas/comparison.schema";
import { VendorReportFormValues } from "../schemas/vendor.schema";
import { TechnologyReportFormValues } from "../schemas/technology.schema";
import { PracticeReportFormValues } from "../schemas/practice.schema";

export function useUrlPrefillComparison(form: UseFormReturn<ComparisonReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const entities = searchParams.get("entities");
  const dimensions = searchParams.get("dimensions");
  const focus = searchParams.get("focus");
  const industry = searchParams.get("industry");
  const teamSize = searchParams.get("teamSize");
  const detailLevel = searchParams.get("detailLevel");
  const chartDensity = searchParams.get("chartDensity");
  const theme = searchParams.get("theme");
  const audience = searchParams.get("audience");
  const themeMode = searchParams.get("themeMode");
  const additionalContext = searchParams.get("additionalContext");

  useEffect(() => {
    if (type === "comparison") {
      if (name) form.setValue("reportName", name);
      
      if (entities) {
        const entityArray = entities.split(",").map((e) => e.trim());
        form.setValue("entities", entityArray);
      }
      
      if (dimensions) {
        const dimensionArray = dimensions.split(",").map((d) => d.trim());
        form.setValue("dimensions", dimensionArray);
      } else if (focus && !dimensions) {
        const defaultDimensions = ["features", "pricing", "security", "performance", "support"];
        form.setValue("dimensions", defaultDimensions);
      }
      
      if (industry) form.setValue("industry", industry);
      
      if (teamSize && ["small", "medium", "large", "enterprise"].includes(teamSize)) {
        form.setValue("teamSize", teamSize as any);
      }
      
      // New prefill parameters
      if (detailLevel && ["brief", "balanced", "comprehensive"].includes(detailLevel)) {
        form.setValue("detailLevel", detailLevel as any);
      }
      
      if (chartDensity) {
        const density = parseInt(chartDensity);
        if (density >= 3 && density <= 20) {
          form.setValue("chartDensity", density);
        }
      }
      
      if (theme && ["default", "professional", "vibrant"].includes(theme)) {
        form.setValue("theme", theme as any);
      }
      
      if (audience && ["technical", "business", "executive"].includes(audience)) {
        form.setValue("audience", audience as any);
      }
      
      if (themeMode && ["light", "dark"].includes(themeMode)) {
        form.setValue("themeMode", themeMode as any);
      }
      
      if (additionalContext) {
        form.setValue("additionalContext", additionalContext);
      } else if (focus) {
        form.setValue("additionalContext", focus);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, entities, dimensions, focus, industry, teamSize, detailLevel, chartDensity, theme, audience, themeMode, additionalContext]);
}

export function useUrlPrefillVendor(form: UseFormReturn<VendorReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const vendor = searchParams.get("vendor");
  const vendorName = searchParams.get("vendorName");
  const purpose = searchParams.get("purpose");
  const evaluationPurpose = searchParams.get("evaluationPurpose");
  const focusAreas = searchParams.get("focusAreas");
  const focus = searchParams.get("focus");
  const dealStage = searchParams.get("dealStage");
  const detailLevel = searchParams.get("detailLevel");
  const chartDensity = searchParams.get("chartDensity");
  const theme = searchParams.get("theme");
  const audience = searchParams.get("audience");
  const themeMode = searchParams.get("themeMode");
  const additionalContext = searchParams.get("additionalContext");

  useEffect(() => {
    if (type === "vendor") {
      if (name) form.setValue("reportName", name);
      if (vendor) form.setValue("vendorName", vendor);
      if (vendorName) form.setValue("vendorName", vendorName);
      
      if (purpose && ["new_purchase", "renewal", "competitive_intelligence", "due_diligence", "cost_optimization"].includes(purpose)) {
        form.setValue("evaluationPurpose", purpose as any);
      } else if (evaluationPurpose && ["new_purchase", "renewal", "competitive_intelligence", "due_diligence", "cost_optimization"].includes(evaluationPurpose)) {
        form.setValue("evaluationPurpose", evaluationPurpose as any);
      }
      
      if (focusAreas) {
        form.setValue("focusAreas", focusAreas.split(",").map((f) => f.trim()));
      } else if (focus) {
        form.setValue("additionalContext", focus);
      }
      
      if (dealStage && ["research", "evaluation", "negotiation", "renewal", "existing_customer"].includes(dealStage)) {
        form.setValue("dealStage", dealStage as any);
      }
      
      // New prefill parameters
      if (detailLevel && ["brief", "balanced", "comprehensive"].includes(detailLevel)) {
        form.setValue("detailLevel", detailLevel as "brief" | "balanced" | "comprehensive");
      }
      
      if (chartDensity) {
        const density = parseInt(chartDensity);
        if (density >= 3 && density <= 20) {
          form.setValue("chartDensity", density);
        }
      }
      
      if (theme && ["default", "professional", "vibrant"].includes(theme)) {
        form.setValue("theme", theme as any);
      }
      
      if (audience && ["technical", "business", "executive"].includes(audience)) {
        form.setValue("audience", audience as any);
      }
      
      if (themeMode && ["light", "dark"].includes(themeMode)) {
        form.setValue("themeMode", themeMode as any);
      }
      
      if (additionalContext) {
        form.setValue("additionalContext", additionalContext);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, vendor, vendorName, purpose, evaluationPurpose, focusAreas, focus, dealStage, detailLevel, chartDensity, theme, audience, themeMode, additionalContext]);
}

export function useUrlPrefillTechnology(form: UseFormReturn<TechnologyReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const technology = searchParams.get("technology");
  const technologyName = searchParams.get("technologyName");
  const category = searchParams.get("category");
  const deployment = searchParams.get("deployment");
  const deploymentModel = searchParams.get("deploymentModel");
  const compliance = searchParams.get("compliance");
  const detailLevel = searchParams.get("detailLevel");
  const chartDensity = searchParams.get("chartDensity");
  const theme = searchParams.get("theme");
  const audience = searchParams.get("audience");
  const themeMode = searchParams.get("themeMode");
  const additionalContext = searchParams.get("additionalContext");

  useEffect(() => {
    if (type === "technology") {
      if (name) form.setValue("reportName", name);
      if (technology) form.setValue("technologyName", technology);
      if (technologyName) form.setValue("technologyName", technologyName);
      if (category) form.setValue("category", category);
      
      if (deployment && ["saas", "on_premise", "hybrid", "open_source"].includes(deployment)) {
        form.setValue("deploymentModel", deployment as any);
      } else if (deploymentModel && ["saas", "on_premise", "hybrid", "open_source"].includes(deploymentModel)) {
        form.setValue("deploymentModel", deploymentModel as any);
      }
      
      if (compliance) {
        form.setValue("complianceRequirements", compliance.split(",").map((c) => c.trim()));
      }
      
      // New prefill parameters
      if (detailLevel && ["brief", "balanced", "comprehensive"].includes(detailLevel)) {
        form.setValue("detailLevel", detailLevel as "brief" | "balanced" | "comprehensive");
      }
      
      if (chartDensity) {
        const density = parseInt(chartDensity);
        if (density >= 3 && density <= 20) {
          form.setValue("chartDensity", density);
        }
      }
      
      if (theme && ["default", "professional", "vibrant"].includes(theme)) {
        form.setValue("theme", theme as any);
      }
      
      if (audience && ["technical", "business", "executive"].includes(audience)) {
        form.setValue("audience", audience as any);
      }
      
      if (themeMode && ["light", "dark"].includes(themeMode)) {
        form.setValue("themeMode", themeMode as any);
      }
      
      if (additionalContext) {
        form.setValue("additionalContext", additionalContext);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, technology, technologyName, category, deployment, deploymentModel, compliance, detailLevel, chartDensity, theme, audience, themeMode, additionalContext]);
}

export function useUrlPrefillPractice(form: UseFormReturn<PracticeReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const practice = searchParams.get("practice");
  const practiceArea = searchParams.get("practiceArea");
  const maturity = searchParams.get("maturity");
  const maturityLevel = searchParams.get("maturityLevel");
  const orgSize = searchParams.get("orgSize");
  const organizationSize = searchParams.get("organizationSize");
  const challenges = searchParams.get("challenges");
  const primaryChallenges = searchParams.get("primaryChallenges");
  const timeline = searchParams.get("timeline");
  const implementationTimeline = searchParams.get("implementationTimeline");
  const detailLevel = searchParams.get("detailLevel");
  const chartDensity = searchParams.get("chartDensity");
  const theme = searchParams.get("theme");
  const audience = searchParams.get("audience");
  const themeMode = searchParams.get("themeMode");
  const additionalContext = searchParams.get("additionalContext");

  useEffect(() => {
    if (type === "practice") {
      if (name) form.setValue("reportName", name);
      
      if (practice) form.setValue("practiceArea", practice);
      if (practiceArea) form.setValue("practiceArea", practiceArea);
      
      if (maturity && ["ad_hoc", "exploring", "developing", "defined", "managed", "optimized"].includes(maturity)) {
        form.setValue("maturityLevel", maturity as any);
      } else if (maturityLevel && ["ad_hoc", "exploring", "developing", "defined", "managed", "optimized"].includes(maturityLevel)) {
        form.setValue("maturityLevel", maturityLevel as any);
      }
      
      if (orgSize && ["startup", "smb", "mid_market", "enterprise", "global_enterprise"].includes(orgSize)) {
        form.setValue("organizationSize", orgSize as any);
      } else if (organizationSize && ["startup", "smb", "mid_market", "enterprise", "global_enterprise"].includes(organizationSize)) {
        form.setValue("organizationSize", organizationSize as any);
      }
      
      if (challenges) {
        form.setValue("primaryChallenges", challenges.split(",").map((c) => c.trim()));
      } else if (primaryChallenges) {
        form.setValue("primaryChallenges", primaryChallenges.split(",").map((c) => c.trim()));
      }
      
      if (timeline && ["immediate", "short_term", "medium_term", "long_term"].includes(timeline)) {
        form.setValue("implementationTimeline", timeline as any);
      } else if (implementationTimeline && ["immediate", "short_term", "medium_term", "long_term"].includes(implementationTimeline)) {
        form.setValue("implementationTimeline", implementationTimeline as any);
      }
      
      // New prefill parameters
      if (detailLevel && ["brief", "balanced", "comprehensive"].includes(detailLevel)) {
        form.setValue("detailLevel", detailLevel as "brief" | "balanced" | "comprehensive");
      }
      
      if (chartDensity) {
        const density = parseInt(chartDensity);
        if (density >= 3 && density <= 20) {
          form.setValue("chartDensity", density);
        }
      }
      
      if (theme && ["default", "professional", "vibrant"].includes(theme)) {
        form.setValue("theme", theme as any);
      }
      
      if (audience && ["technical", "business", "executive"].includes(audience)) {
        form.setValue("audience", audience as any);
      }
      
      if (themeMode && ["light", "dark"].includes(themeMode)) {
        form.setValue("themeMode", themeMode as any);
      }
      
      if (additionalContext) {
        form.setValue("additionalContext", additionalContext);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, practice, practiceArea, maturity, maturityLevel, orgSize, organizationSize, challenges, primaryChallenges, timeline, implementationTimeline, detailLevel, chartDensity, theme, audience, themeMode, additionalContext]);
}

// Legacy export for backwards compatibility
export const useUrlPrefill = useUrlPrefillComparison;
