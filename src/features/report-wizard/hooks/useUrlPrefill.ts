import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { UseFormReturn } from "react-hook-form";
import { ComparisonReportFormValues } from "../schemas/comparison.schema";
import { VendorReportFormValues } from "../schemas/vendor.schema";
import { TechnologyReportFormValues } from "../schemas/technology.schema";
import { PracticeReportFormValues } from "../schemas/practice.schema";

export function useUrlPrefillComparison(form: UseFormReturn<ComparisonReportFormValues>) {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const type = searchParams.get("type");
    const name = searchParams.get("name");
    const entities = searchParams.get("entities");
    const dimensions = searchParams.get("dimensions");
    const industry = searchParams.get("industry");
    const teamSize = searchParams.get("teamSize");

    if (type === "comparison") {
      if (name) {
        form.setValue("reportName", name);
      }
      if (entities) {
        form.setValue("entities", entities.split(",").map((e) => e.trim()));
      }
      if (dimensions) {
        form.setValue("dimensions", dimensions.split(",").map((d) => d.trim()));
      }
      if (industry) {
        form.setValue("industry", industry);
      }
      if (teamSize && ["small", "medium", "large", "enterprise"].includes(teamSize)) {
        form.setValue("teamSize", teamSize as any);
      }
    }
  }, [searchParams, form]);
}

export function useUrlPrefillVendor(form: UseFormReturn<VendorReportFormValues>) {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const type = searchParams.get("type");
    const name = searchParams.get("name");
    const vendor = searchParams.get("vendor");
    const purpose = searchParams.get("purpose");
    const focusAreas = searchParams.get("focusAreas");
    const focus = searchParams.get("focus"); // Alternative parameter name
    const dealStage = searchParams.get("dealStage");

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
  }, [searchParams, form]);
}

export function useUrlPrefillTechnology(form: UseFormReturn<TechnologyReportFormValues>) {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const type = searchParams.get("type");
    const name = searchParams.get("name");
    const technology = searchParams.get("technology");
    const category = searchParams.get("category");
    const deployment = searchParams.get("deployment");
    const compliance = searchParams.get("compliance");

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
  }, [searchParams, form]);
}

export function useUrlPrefillPractice(form: UseFormReturn<PracticeReportFormValues>) {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const type = searchParams.get("type");
    const name = searchParams.get("name");
    const practice = searchParams.get("practice");
    const maturity = searchParams.get("maturity");
    const orgSize = searchParams.get("orgSize");
    const challenges = searchParams.get("challenges");
    const timeline = searchParams.get("timeline");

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
  }, [searchParams, form]);
}

// Legacy export for backwards compatibility
export const useUrlPrefill = useUrlPrefillComparison;
