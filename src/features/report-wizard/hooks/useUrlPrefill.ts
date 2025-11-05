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
  const focus = searchParams.get("focus"); // Alternative to dimensions
  const industry = searchParams.get("industry");
  const teamSize = searchParams.get("teamSize");

  useEffect(() => {
    console.log("[useUrlPrefillComparison] URL params:", { type, name, entities, dimensions, industry, teamSize });
    
    if (type === "comparison") {
      console.log("[useUrlPrefillComparison] Applying comparison prefills...");
      
      if (name) {
        console.log("[useUrlPrefillComparison] Setting reportName:", name);
        form.setValue("reportName", name);
      }
      if (entities) {
        const entityArray = entities.split(",").map((e) => e.trim());
        console.log("[useUrlPrefillComparison] Setting entities:", entityArray);
        form.setValue("entities", entityArray);
      }
      if (dimensions) {
        const dimensionArray = dimensions.split(",").map((d) => d.trim());
        console.log("[useUrlPrefillComparison] Setting dimensions:", dimensionArray);
        form.setValue("dimensions", dimensionArray);
      } else if (focus && !dimensions) {
        // If focus is provided but no dimensions, use common defaults
        const defaultDimensions = ["features", "pricing", "security", "performance", "support"];
        console.log("[useUrlPrefillComparison] No dimensions provided, using defaults:", defaultDimensions);
        form.setValue("dimensions", defaultDimensions);
        // Store the focus description in additionalContext
        form.setValue("additionalContext", `Focus: ${focus}`);
      }
      if (industry) {
        console.log("[useUrlPrefillComparison] Setting industry:", industry);
        form.setValue("industry", industry);
      }
      if (teamSize && ["small", "medium", "large", "enterprise"].includes(teamSize)) {
        console.log("[useUrlPrefillComparison] Setting teamSize:", teamSize);
        form.setValue("teamSize", teamSize as any);
      }
      
      console.log("[useUrlPrefillComparison] Final form values:", form.getValues());
    }
    // Only depend on the actual values, not the objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, entities, dimensions, focus, industry, teamSize]);
}

export function useUrlPrefillVendor(form: UseFormReturn<VendorReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const vendor = searchParams.get("vendor");
  const purpose = searchParams.get("purpose");
  const focusAreas = searchParams.get("focusAreas");
  const focus = searchParams.get("focus"); // Alternative parameter name
  const dealStage = searchParams.get("dealStage");

  useEffect(() => {
    console.log("[useUrlPrefillVendor] URL params:", { type, name, vendor, purpose, focusAreas, focus, dealStage });

    if (type === "vendor") {
      if (name) {
        form.setValue("reportName", name);
      }
      if (vendor) {
        form.setValue("vendorName", vendor);
      }
      if (purpose && ["new_purchase", "renewal", "competitive_intelligence", "due_diligence"].includes(purpose)) {
        form.setValue("evaluationPurpose", purpose as any);
      }
      // Handle both 'focusAreas' and 'focus' parameters
      if (focusAreas) {
        form.setValue("focusAreas", focusAreas.split(",").map((f) => f.trim()));
      } else if (focus) {
        form.setValue("focusAreas", [focus]);
      }
      if (dealStage && ["research", "evaluation", "negotiation", "renewal"].includes(dealStage)) {
        form.setValue("dealStage", dealStage as any);
      }
    }
    // Only depend on the actual values, not the objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, vendor, purpose, focusAreas, focus, dealStage]);
}

export function useUrlPrefillTechnology(form: UseFormReturn<TechnologyReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const technology = searchParams.get("technology");
  const category = searchParams.get("category");
  const deployment = searchParams.get("deployment");
  const compliance = searchParams.get("compliance");

  useEffect(() => {
    if (type === "technology") {
      if (name) {
        form.setValue("reportName", name);
      }
      if (technology) {
        form.setValue("technologyName", technology);
      }
      if (category) {
        form.setValue("category", category);
      }
      if (deployment && ["saas", "on_premise", "hybrid", "open_source"].includes(deployment)) {
        form.setValue("deploymentModel", deployment as any);
      }
      if (compliance) {
        form.setValue("complianceRequirements", compliance.split(",").map((c) => c.trim()));
      }
    }
    // Only depend on the actual values, not the objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, technology, category, deployment, compliance]);
}

export function useUrlPrefillPractice(form: UseFormReturn<PracticeReportFormValues>) {
  const [searchParams] = useSearchParams();
  
  // Extract values
  const type = searchParams.get("type");
  const name = searchParams.get("name");
  const practice = searchParams.get("practice");
  const maturity = searchParams.get("maturity");
  const orgSize = searchParams.get("orgSize");
  const challenges = searchParams.get("challenges");
  const timeline = searchParams.get("timeline");

  useEffect(() => {
    if (type === "practice") {
      if (name) {
        form.setValue("reportName", name);
      }
      if (practice) {
        form.setValue("practiceArea", practice);
      }
      if (maturity && ["ad_hoc", "developing", "defined", "managed", "optimized"].includes(maturity)) {
        form.setValue("maturityLevel", maturity as any);
      }
      if (orgSize && ["startup", "smb", "mid_market", "enterprise", "global_enterprise"].includes(orgSize)) {
        form.setValue("organizationSize", orgSize as any);
      }
      if (challenges) {
        form.setValue("primaryChallenges", challenges.split(",").map((c) => c.trim()));
      }
      if (timeline && ["immediate", "short_term", "medium_term", "long_term"].includes(timeline)) {
        form.setValue("implementationTimeline", timeline as any);
      }
    }
    // Only depend on the actual values, not the objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, name, practice, maturity, orgSize, challenges, timeline]);
}

// Legacy export for backwards compatibility
export const useUrlPrefill = useUrlPrefillComparison;
