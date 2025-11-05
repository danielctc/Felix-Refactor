import { useEffect } from "react";
import { UseFormReturn } from "react-hook-form";

interface SmartDefaultsConfig {
  form: UseFormReturn<any>;
  reportType: string | null;
}

export function useSmartDefaults({ form, reportType }: SmartDefaultsConfig) {
  const formValues = form.watch();

  useEffect(() => {
    if (!reportType) return;

    // Industry-based smart defaults
    if (formValues.industry === "Healthcare") {
      const currentCompliance = formValues.complianceRequirements || [];
      if (!currentCompliance.includes("hipaa") && form.getValues("complianceRequirements") !== undefined) {
        form.setValue("complianceRequirements", [...currentCompliance, "hipaa"]);
      }
    }

    if (formValues.industry === "Finance") {
      const currentCompliance = formValues.complianceRequirements || [];
      const financialCompliance = ["soc2", "pci_dss"];
      const toAdd = financialCompliance.filter(c => !currentCompliance.includes(c));
      if (toAdd.length > 0 && form.getValues("complianceRequirements") !== undefined) {
        form.setValue("complianceRequirements", [...currentCompliance, ...toAdd]);
      }
    }

    // Team size based defaults for detail level
    if (formValues.teamSize === "enterprise" && !form.formState.dirtyFields.detailLevel) {
      form.setValue("detailLevel", "comprehensive");
    } else if (formValues.teamSize === "small" && !form.formState.dirtyFields.detailLevel) {
      form.setValue("detailLevel", "concise");
    }

    // Contract value based defaults
    if (formValues.contractValueMax && formValues.contractValueMax > 500000) {
      if (!form.formState.dirtyFields.detailLevel) {
        form.setValue("detailLevel", "comprehensive");
      }
      if (!form.formState.dirtyFields.audience) {
        form.setValue("audience", "executive");
      }
    }

    // Practice maturity level based org size suggestions
    if (reportType === "practice") {
      if (formValues.organizationSize === "enterprise" && formValues.maturityLevel === "initial") {
        // Suggest they might want a higher maturity target
        console.log("Suggestion: Enterprise organizations often target higher maturity levels");
      }
    }

    // Technology deployment model based on industry
    if (reportType === "technology") {
      if (formValues.industry === "Government" && !form.formState.dirtyFields.deploymentModel) {
        form.setValue("deploymentModel", "on_premise");
      }
      if (formValues.industry === "Healthcare" && !form.formState.dirtyFields.complianceRequirements) {
        form.setValue("complianceRequirements", ["hipaa", "soc2"]);
      }
    }
  }, [formValues, reportType, form]);
}