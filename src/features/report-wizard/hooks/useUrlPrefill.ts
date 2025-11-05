import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { UseFormReturn } from "react-hook-form";
import { ComparisonReportFormValues } from "../schemas/comparison.schema";

export function useUrlPrefill(form: UseFormReturn<ComparisonReportFormValues>) {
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
