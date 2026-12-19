import { describe, expect, it } from "vitest";
import { convertCurrency, DEFAULT_EXCHANGE_RATES, formatMoney } from "@/lib/currency/converter";
import { computeDeadlineState } from "@/lib/deadlines/calculator";
import { calculateFinancialSummary } from "@/lib/finance/estimator";

describe("Deadline calculator", () => {
  const ref = new Date("2026-12-18T10:00:00Z");

  it("classifies urgent deadlines within 30 days accurately", () => {
    const calc = computeDeadlineState("2027-01-08", "open", ref);
    expect(calc.daysRemaining).toBe(21);
    expect(calc.urgency).toBe("urgent");
    expect(calc.label).toBe("21 days left");
  });

  it("classifies upcoming and planned deadlines accurately", () => {
    const upcoming = computeDeadlineState("2027-02-20", "open", ref);
    expect(upcoming.urgency).toBe("upcoming");

    const planned = computeDeadlineState("2027-05-31", "upcoming", ref);
    expect(planned.urgency).toBe("planned");
  });

  it("never guesses missing dates for rolling or unverified records", () => {
    const rolling = computeDeadlineState(null, "rolling", ref);
    expect(rolling.urgency).toBe("rolling");
    expect(rolling.daysRemaining).toBeNull();

    const missing = computeDeadlineState(null, "upcoming", ref);
    expect(missing.urgency).toBe("unverified");
  });
});

describe("Currency converter & Financial estimator", () => {
  it("converts currencies deterministically with snapshot metadata and handles nulls", () => {
    expect(convertCurrency(null, "EUR", "USD")).toBeNull();

    const res = convertCurrency(22290, "EUR", "USD", DEFAULT_EXCHANGE_RATES);
    expect(res).not.toBeNull();
    expect(res!.rateDate).toBe("2026-12-01");
    expect(res!.amount).toBe(Math.round(22290 / DEFAULT_EXCHANGE_RATES.EUR.rateFromUsd));
    expect(formatMoney(4380, "CHF")).toBe("CHF 4,380");
    expect(formatMoney(null, "EUR")).toBe("Not published");
  });

  it("separates confirmed tuition from estimated expenses, computes INR, and scales multi-year duration", () => {
    const inrConverted = convertCurrency(1000, "USD", "INR", DEFAULT_EXCHANGE_RATES);
    expect(inrConverted).not.toBeNull();
    expect(inrConverted!.amount).toBe(Math.round(1000 * DEFAULT_EXCHANGE_RATES.INR.rateFromUsd));
    expect(formatMoney(84600, "INR")).toBe("₹84,600");

    const summary = calculateFinancialSummary(
      {
        currency: "CHF",
        programDurationMonths: 24,
        tuitionConfirmed: 4380,
        tuitionIsConfirmed: true,
        accommodationEst: 12000,
        foodEst: 5000,
        transportEst: 1000,
        insuranceEst: 1500,
        visaEst: 400,
        travelEst: 1400,
        otherEst: 1000,
        scholarshipOffset: 2000,
      },
      30000,
      DEFAULT_EXCHANGE_RATES,
    );

    expect(summary.confirmedTotal).toBe(4380);
    expect(summary.estimatedTotal).toBe(22300);
    expect(summary.grossTotal).toBe(26680);
    expect(summary.netAfterScholarship).toBe(24680);
    expect(summary.usdEquivalentNet).toBeGreaterThan(24680);
    expect(summary.budgetDeltaUsd).not.toBeNull();
    expect(summary.durationYears).toBe(2);
    expect(summary.totalProgramConfirmed).toBe(8760);
    expect(summary.totalProgramEstimated).toBe(42800);
    expect(summary.totalProgramNet).toBe(47560);
    expect(summary.totalProgramUsdEquivalentNet).not.toBeNull();
    expect(summary.totalProgramUsdEquivalentNet!).toBeGreaterThan(summary.usdEquivalentNet!);
  });
});
