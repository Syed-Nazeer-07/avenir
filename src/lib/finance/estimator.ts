import { convertCurrency } from "@/lib/currency/converter";
import type { CurrencyCode, ExchangeRateSnapshot, FinancialPlan } from "@/types/domain";

export interface FinancialBreakdownSummary {
  confirmedTotal: number;
  estimatedTotal: number;
  grossTotal: number;
  netAfterScholarship: number;
  usdEquivalentNet: number | null;
  budgetDeltaUsd: number | null;
  programDurationMonths: number;
  durationYears: number;
  totalProgramConfirmed: number;
  totalProgramEstimated: number;
  totalProgramGross: number;
  totalProgramNet: number;
  totalProgramUsdEquivalentNet: number | null;
  lineItems: {
    key: string;
    label: string;
    amount: number;
    totalProgramAmount: number;
    category: "confirmed" | "estimated" | "offset";
  }[];
}

export function calculateFinancialSummary(
  plan: Pick<
    FinancialPlan,
    | "currency"
    | "tuitionConfirmed"
    | "tuitionIsConfirmed"
    | "accommodationEst"
    | "foodEst"
    | "transportEst"
    | "insuranceEst"
    | "visaEst"
    | "travelEst"
    | "otherEst"
    | "scholarshipOffset"
  > & { programDurationMonths?: number },
  budgetAmountUsd: number | null = null,
  rates?: Record<CurrencyCode, ExchangeRateSnapshot>,
): FinancialBreakdownSummary {
  const programDurationMonths = Math.max(6, Math.round(plan.programDurationMonths ?? 12));
  const durationYears = Number((programDurationMonths / 12).toFixed(2));

  const tuition = Math.max(0, plan.tuitionConfirmed);
  const confirmedTotal = plan.tuitionIsConfirmed ? tuition : 0;
  const unconfirmedTuition = plan.tuitionIsConfirmed ? 0 : tuition;

  const recurringAnnualLiving =
    Math.max(0, plan.accommodationEst) +
    Math.max(0, plan.foodEst) +
    Math.max(0, plan.transportEst) +
    Math.max(0, plan.insuranceEst) +
    Math.max(0, plan.otherEst);

  const upfrontOneTime = Math.max(0, plan.visaEst) + Math.max(0, plan.travelEst);

  const estimatedTotal = unconfirmedTuition + recurringAnnualLiving + upfrontOneTime;
  const grossTotal = confirmedTotal + estimatedTotal;
  const scholarshipAnnual = Math.max(0, plan.scholarshipOffset);
  const netAfterScholarship = Math.max(0, grossTotal - scholarshipAnnual);

  const totalProgramTuition = Math.round(tuition * durationYears);
  const totalProgramConfirmed = plan.tuitionIsConfirmed ? totalProgramTuition : 0;
  const totalProgramUnconfirmedTuition = plan.tuitionIsConfirmed ? 0 : totalProgramTuition;
  const totalProgramLiving = Math.round(recurringAnnualLiving * durationYears);
  const totalProgramEstimated =
    totalProgramUnconfirmedTuition + totalProgramLiving + upfrontOneTime;
  const totalProgramGross = totalProgramConfirmed + totalProgramEstimated;
  const totalProgramScholarship = Math.round(scholarshipAnnual * durationYears);
  const totalProgramNet = Math.max(0, totalProgramGross - totalProgramScholarship);

  const usdConv = convertCurrency(netAfterScholarship, plan.currency, "USD", rates);
  const usdEquivalentNet = usdConv ? usdConv.amount : null;
  const budgetDeltaUsd =
    budgetAmountUsd !== null && usdEquivalentNet !== null
      ? budgetAmountUsd - usdEquivalentNet
      : null;

  const totalUsdConv = convertCurrency(totalProgramNet, plan.currency, "USD", rates);
  const totalProgramUsdEquivalentNet = totalUsdConv ? totalUsdConv.amount : null;

  const lineItems: FinancialBreakdownSummary["lineItems"] = [
    {
      key: "tuition",
      label: plan.tuitionIsConfirmed
        ? "Tuition (Published / Confirmed)"
        : "Tuition (Estimated)",
      amount: tuition,
      totalProgramAmount: totalProgramTuition,
      category: plan.tuitionIsConfirmed ? "confirmed" : "estimated",
    },
    {
      key: "accommodation",
      label: "Accommodation",
      amount: Math.max(0, plan.accommodationEst),
      totalProgramAmount: Math.round(Math.max(0, plan.accommodationEst) * durationYears),
      category: "estimated",
    },
    {
      key: "food",
      label: "Food & Groceries",
      amount: Math.max(0, plan.foodEst),
      totalProgramAmount: Math.round(Math.max(0, plan.foodEst) * durationYears),
      category: "estimated",
    },
    {
      key: "transport",
      label: "Local Transportation",
      amount: Math.max(0, plan.transportEst),
      totalProgramAmount: Math.round(Math.max(0, plan.transportEst) * durationYears),
      category: "estimated",
    },
    {
      key: "insurance",
      label: "Health Insurance",
      amount: Math.max(0, plan.insuranceEst),
      totalProgramAmount: Math.round(Math.max(0, plan.insuranceEst) * durationYears),
      category: "estimated",
    },
    {
      key: "visa",
      label: "Visa & Immigration Fees (Upfront)",
      amount: Math.max(0, plan.visaEst),
      totalProgramAmount: Math.max(0, plan.visaEst),
      category: "estimated",
    },
    {
      key: "travel",
      label: "International Travel (Upfront)",
      amount: Math.max(0, plan.travelEst),
      totalProgramAmount: Math.max(0, plan.travelEst),
      category: "estimated",
    },
    {
      key: "other",
      label: "Books, Deposits & Contingency",
      amount: Math.max(0, plan.otherEst),
      totalProgramAmount: Math.round(Math.max(0, plan.otherEst) * durationYears),
      category: "estimated",
    },
  ];

  if (scholarshipAnnual > 0) {
    lineItems.push({
      key: "scholarship",
      label: "Scholarship / Funding Offset",
      amount: -scholarshipAnnual,
      totalProgramAmount: -totalProgramScholarship,
      category: "offset",
    });
  }

  return {
    confirmedTotal,
    estimatedTotal,
    grossTotal,
    netAfterScholarship,
    usdEquivalentNet,
    budgetDeltaUsd,
    programDurationMonths,
    durationYears,
    totalProgramConfirmed,
    totalProgramEstimated,
    totalProgramGross,
    totalProgramNet,
    totalProgramUsdEquivalentNet,
    lineItems,
  };
}
