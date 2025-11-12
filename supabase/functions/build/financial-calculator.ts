export interface FinancialInputs {
  cloudMonthlySpend: number;
  egressMonthlyGb: number;
  egressRatePerGb: number;
  terminationFee: number;
  onpremCapex: number;
  onpremOpexMonthly: number;
  horizonYears: number;
}

export function calculateTCO(inputs: FinancialInputs) {
  const months = inputs.horizonYears * 12;
  
  // Cloud TCO
  const cloudRunCost = inputs.cloudMonthlySpend * months;
  const egressCost = inputs.egressMonthlyGb * inputs.egressRatePerGb * months;
  const cloudTCO = cloudRunCost + egressCost + inputs.terminationFee;
  
  // Target TCO
  const targetOpex = inputs.onpremOpexMonthly * months;
  const targetTCO = targetOpex + inputs.onpremCapex;
  
  // Savings & Payback
  const totalSaving = cloudTCO - targetTCO;
  const monthlySaving = inputs.cloudMonthlySpend - inputs.onpremOpexMonthly;
  const paybackMonths = inputs.onpremCapex / monthlySaving;
  
  return {
    cloudTCO,
    targetTCO,
    totalSaving,
    monthlySaving,
    paybackMonths,
    breakpoint: paybackMonths < months ? 'positive' : 'negative'
  };
}
