import { describe, expect, it } from "vitest";
import {
  allocateCpfThenCash,
  allocateGrantCpfThenCash,
  buildBookingPhase,
  buildDownpaymentPhases,
  calculateAncillaryFees,
  calculateBtoFinances,
  calculateLegalFees,
  calculateLoanStampDuty,
  calculateMonthlyInstallment,
  calculateMsr,
  getMsrStatus,
  getSurveyFee,
  lookupEhgGrant,
} from "./index";

describe("lookupEhgGrant", () => {
  it("returns 0 for zero or negative income", () => {
    expect(lookupEhgGrant(0)).toBe(0);
    expect(lookupEhgGrant(-100)).toBe(0);
  });

  it("returns 0 above the $9,000 ceiling", () => {
    expect(lookupEhgGrant(9000.01)).toBe(0);
    expect(lookupEhgGrant(12000)).toBe(0);
  });

  it("matches Endowus/CPF first-timer household bands", () => {
    expect(lookupEhgGrant(1500)).toBe(120_000);
    expect(lookupEhgGrant(1501)).toBe(110_000);
    expect(lookupEhgGrant(4500)).toBe(70_000);
    expect(lookupEhgGrant(7000)).toBe(30_000);
    expect(lookupEhgGrant(8501)).toBe(5_000);
    expect(lookupEhgGrant(9000)).toBe(5_000);
  });
});

describe("fees", () => {
  it("computes tiered legal fees", () => {
    expect(calculateLegalFees(30_000)).toBe(27);
    expect(calculateLegalFees(60_000)).toBe(49);
    // $400k: 27 + 21.6 + 204 = 252.6 → ceil 253
    expect(calculateLegalFees(400_000)).toBe(253);
  });

  it("returns survey fees by flat type", () => {
    expect(getSurveyFee("TWO_ROOM_FLEXI")).toBe(163.5);
    expect(getSurveyFee("THREE_ROOM")).toBe(231.6);
    expect(getSurveyFee("FOUR_ROOM")).toBe(299.75);
    expect(getSurveyFee("FIVE_ROOM")).toBe(354.25);
    expect(getSurveyFee("EXECUTIVE")).toBe(408.75);
  });

  it("caps loan stamp duty at $500", () => {
    expect(calculateLoanStampDuty(100_000)).toBe(400);
    expect(calculateLoanStampDuty(200_000)).toBe(500);
  });
});

describe("downpayment allocation", () => {
  it("uses CPF before cash", () => {
    const split = allocateCpfThenCash(20_000, 12_000);
    expect(split.fromCpf).toBe(12_000);
    expect(split.fromCash).toBe(8_000);
    expect(split.remainingCpfAfter).toBe(0);
  });

  it("applies grant before CPF at key collection", () => {
    const split = allocateGrantCpfThenCash(80_000, 20_000, 50_000);
    expect(split.fromGrant).toBe(50_000);
    expect(split.fromCpf).toBe(20_000);
    expect(split.fromCash).toBe(10_000);
  });

  it("builds booking fees by flat type", () => {
    expect(buildBookingPhase("TWO_ROOM_FLEXI").totalCash).toBe(510);
    expect(buildBookingPhase("THREE_ROOM").totalCash).toBe(1010);
    expect(buildBookingPhase("FOUR_ROOM").totalCash).toBe(2010);
    expect(buildBookingPhase("FIVE_ROOM").totalCash).toBe(2010);
  });

  it("enforces bank 5% cash hard floor at agreement", () => {
    const { agreement } = buildDownpaymentPhases(
      "BANK",
      400_000,
      100_000,
      0,
    );
    expect(agreement.mandatoryCash).toBe(20_000);
    expect(agreement.split.fromCash).toBeGreaterThanOrEqual(20_000);
    expect(agreement.percentOfPrice).toBe(10);
  });
});

describe("mortgage and MSR", () => {
  it("computes a positive monthly installment", () => {
    const installment = calculateMonthlyInstallment(300_000, 2.6, 25);
    expect(installment).toBeGreaterThan(1300);
    expect(installment).toBeLessThan(1400);
  });

  it("flags MSR above 30%", () => {
    const msr = calculateMsr(2000, 5000);
    expect(msr).toBeCloseTo(0.4);
    expect(getMsrStatus(msr)).toBe("warning");
  });

  it("returns na when income is zero", () => {
    expect(calculateMsr(1000, 0)).toBeNull();
    expect(getMsrStatus(null)).toBe("na");
  });
});

describe("calculateBtoFinances", () => {
  it("adds SC/PR premium and deducts EHG for net price", () => {
    const result = calculateBtoFinances({
      citizenship: "SC_PR",
      combinedGrossMonthlyIncome: 4500,
      flatType: "FOUR_ROOM",
      estimatedPurchasePrice: 400_000,
      financing: "HDB",
      combinedCpfOaBalance: 80_000,
      availableCashSavings: 50_000,
      loanTenureYears: 25,
      bankInterestRatePercent: 3.5,
    });

    expect(result.scPrPremium).toBe(10_000);
    expect(result.effectivePurchasePrice).toBe(410_000);
    expect(result.ehgGrant).toBe(70_000);
    expect(result.netPurchasePrice).toBe(340_000);
    expect(result.loanAmount).toBe(307_500);
    expect(result.interestRatePercent).toBe(2.6);
    expect(result.fees.total).toBeGreaterThan(0);
    expect(calculateAncillaryFees(410_000, "FOUR_ROOM", 307_500).total).toBe(
      result.fees.total,
    );
  });

  it("throws on negative inputs", () => {
    expect(() =>
      calculateBtoFinances({
        citizenship: "SC_SC",
        combinedGrossMonthlyIncome: -1,
        flatType: "THREE_ROOM",
        estimatedPurchasePrice: 300_000,
        financing: "HDB",
        combinedCpfOaBalance: 0,
        availableCashSavings: 0,
        loanTenureYears: 25,
        bankInterestRatePercent: 3.5,
      }),
    ).toThrow(/combinedGrossMonthlyIncome/);
  });
});
