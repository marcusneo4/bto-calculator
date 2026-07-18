import { describe, expect, it } from "vitest";
import {
  allocateCpfThenCash,
  allocateGrantCpfThenCash,
  buildBookingPhase,
  buildDownpaymentPhases,
  calculateAncillaryFees,
  calculateBtoFinances,
  calculateBuyerStampDuty,
  calculateLegalFees,
  calculateLoanStampDuty,
  calculateMaxLoanTenureYears,
  calculateMonthlyInstallment,
  calculateMsr,
  clampLoanTenureYears,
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
  it("computes Buyer's Stamp Duty that scales with purchase price", () => {
    expect(calculateBuyerStampDuty(180_000)).toBe(1_800);
    expect(calculateBuyerStampDuty(360_000)).toBe(5_400);
    expect(calculateBuyerStampDuty(450_000)).toBe(8_100);
    expect(calculateBuyerStampDuty(600_000)).toBeGreaterThan(
      calculateBuyerStampDuty(450_000),
    );
  });

  it("computes tiered legal fees per Endowus/HDB schedule", () => {
    expect(calculateLegalFees(30_000)).toBe(27);
    expect(calculateLegalFees(60_000)).toBe(49);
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

  it("builds booking fees by flat type (4-room and bigger share $2,000)", () => {
    expect(buildBookingPhase("TWO_ROOM_FLEXI").optionFee).toBe(500);
    expect(buildBookingPhase("THREE_ROOM").optionFee).toBe(1_000);
    expect(buildBookingPhase("FOUR_ROOM").optionFee).toBe(2_000);
    expect(buildBookingPhase("FIVE_ROOM").optionFee).toBe(2_000);
    expect(buildBookingPhase("EXECUTIVE").optionFee).toBe(2_000);
    expect(buildBookingPhase("FOUR_ROOM").totalCash).toBe(2_010);
  });

  it("enforces HDB 5% / 20% downpayment schedule", () => {
    const { agreement, keyCollection } = buildDownpaymentPhases(
      "HDB",
      400_000,
      100_000,
      50_000,
    );
    expect(agreement.percentOfPrice).toBe(5);
    expect(agreement.amountDue).toBe(20_000);
    expect(keyCollection.percentOfPrice).toBe(20);
    expect(keyCollection.amountDue).toBe(80_000);
    expect(keyCollection.split.fromGrant).toBe(50_000);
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

describe("loan tenure by age", () => {
  it("caps HDB tenure at min(25, floor(65 - avg age))", () => {
    expect(calculateMaxLoanTenureYears("HDB", 25, 25)).toBe(25);
    expect(calculateMaxLoanTenureYears("HDB", 45, 45)).toBe(20);
    expect(calculateMaxLoanTenureYears("HDB", 50, 40)).toBe(20);
  });

  it("caps bank tenure at min(30, floor(65 - avg age))", () => {
    expect(calculateMaxLoanTenureYears("BANK", 25, 25)).toBe(30);
    expect(calculateMaxLoanTenureYears("BANK", 40, 40)).toBe(25);
  });

  it("clamps requested tenure into the allowed range", () => {
    expect(clampLoanTenureYears(30, "HDB", 25, 25)).toBe(25);
    expect(clampLoanTenureYears(10, "HDB", 25, 25)).toBe(10);
    expect(clampLoanTenureYears(40, "BANK", 25, 25)).toBe(30);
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
      applicant1Age: 25,
      applicant2Age: 25,
      loanTenureYears: 25,
      bankInterestRatePercent: 3.5,
    });

    expect(result.scPrPremium).toBe(10_000);
    expect(result.effectivePurchasePrice).toBe(410_000);
    expect(result.ehgGrant).toBe(70_000);
    expect(result.netPurchasePrice).toBe(340_000);
    expect(result.loanAmount).toBe(307_500);
    expect(result.interestRatePercent).toBe(2.6);
    expect(result.maxLoanTenureYears).toBe(25);
    expect(result.loanTenureYears).toBe(25);
    expect(result.averageApplicantAge).toBe(25);
    expect(result.fees.total).toBeGreaterThan(0);
    expect(calculateAncillaryFees(410_000, "FOUR_ROOM", 307_500).total).toBe(
      result.fees.total,
    );
  });

  it("clamps tenure when ages reduce the maximum", () => {
    const result = calculateBtoFinances({
      citizenship: "SC_SC",
      combinedGrossMonthlyIncome: 10500,
      flatType: "FOUR_ROOM",
      estimatedPurchasePrice: 450_000,
      financing: "HDB",
      combinedCpfOaBalance: 100_000,
      availableCashSavings: 30_000,
      applicant1Age: 45,
      applicant2Age: 45,
      loanTenureYears: 25,
      bankInterestRatePercent: 3.5,
    });

    expect(result.maxLoanTenureYears).toBe(20);
    expect(result.loanTenureYears).toBe(20);
    expect(result.ehgGrant).toBe(0);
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
        applicant1Age: 25,
        applicant2Age: 25,
        loanTenureYears: 25,
        bankInterestRatePercent: 3.5,
      }),
    ).toThrow(/combinedGrossMonthlyIncome/);
  });
});
