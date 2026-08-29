import { describe, expect, it } from "vitest";
import {
  allocateCpfThenCash,
  allocateFeeFromCpf,
  allocateGrantCpfThenCash,
  buildBookingPhase,
  buildCashOnlyFeeSplit,
  buildDownpaymentPhases,
  calculateAncillaryFees,
  calculateBtoFinances,
  calculateBuyerStampDuty,
  calculateCpfTransactionAndLodgmentFees,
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

  it("returns CPF transaction and lodgment fee estimate", () => {
    expect(calculateCpfTransactionAndLodgmentFees()).toBeCloseTo(92.3, 1);
  });

  it("allocates CPF to eligible fees before cash", () => {
    const { split, remainingCpf } = allocateFeeFromCpf(10_000, 6_000);
    expect(split.fromCpf).toBe(6_000);
    expect(split.fromCash).toBe(4_000);
    expect(remainingCpf).toBe(0);
  });

  it("keeps survey fee as cash-only", () => {
    const split = buildCashOnlyFeeSplit(299.75);
    expect(split.fromCpf).toBe(0);
    expect(split.fromCash).toBe(299.75);
  });

  it("allocates CPF across agreement-phase fees after downpayment", () => {
    const fees = calculateAncillaryFees(400_000, "FOUR_ROOM", 300_000, 50_000, 0);
    expect(fees.splits.buyerStampDuty.fromCpf).toBeGreaterThan(0);
    expect(fees.splits.legalFees.fromCpf).toBeGreaterThan(0);
    expect(fees.splits.surveyFee.fromCpf).toBe(0);
    expect(fees.agreementPhaseCash).toBeLessThan(
      fees.buyerStampDuty + fees.legalFees + fees.cpfTransactionAndLodgmentFees,
    );
  });

  it("allocates remaining CPF to loan stamp duty at key collection", () => {
    const fees = calculateAncillaryFees(400_000, "FOUR_ROOM", 300_000, 0, 500);
    expect(fees.splits.loanStampDuty.fromCpf).toBe(500);
    expect(fees.splits.loanStampDuty.fromCash).toBe(0);
    expect(fees.keyCollectionPhaseCash).toBe(fees.surveyFee);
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
  it("sets HDB max to floor(65 - avg age)", () => {
    expect(calculateMaxLoanTenureYears("HDB", 25, 25)).toBe(40);
    expect(calculateMaxLoanTenureYears("HDB", 45, 45)).toBe(20);
    expect(calculateMaxLoanTenureYears("HDB", 50, 40)).toBe(20);
  });

  it("caps bank tenure at min(30, floor(65 - avg age))", () => {
    expect(calculateMaxLoanTenureYears("BANK", 25, 25)).toBe(30);
    expect(calculateMaxLoanTenureYears("BANK", 40, 40)).toBe(25);
  });

  it("clamps requested tenure into the allowed range", () => {
    expect(clampLoanTenureYears(30, "HDB", 25, 25)).toBe(30);
    expect(clampLoanTenureYears(10, "HDB", 25, 25)).toBe(25);
    expect(clampLoanTenureYears(45, "HDB", 25, 25)).toBe(40);
    expect(clampLoanTenureYears(10, "HDB", 45, 45)).toBe(20);
    expect(clampLoanTenureYears(40, "BANK", 25, 25)).toBe(30);
    expect(clampLoanTenureYears(3, "BANK", 25, 25)).toBe(5);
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
    expect(result.maxLoanTenureYears).toBe(40);
    expect(result.loanTenureYears).toBe(25);
    expect(result.averageApplicantAge).toBe(25);
    expect(result.fees.total).toBeGreaterThan(0);
    expect(result.totalCpfUsed).toBeGreaterThan(
      result.agreement.split.fromCpf + result.keyCollection.split.fromCpf,
    );
    expect(calculateAncillaryFees(
      410_000,
      "FOUR_ROOM",
      307_500,
      result.agreement.split.remainingCpfAfter,
      result.keyCollection.split.remainingCpfAfter,
    ).total).toBe(result.fees.total);

    // Must match timeline rollup: booking + agreement/key cash + fee phase cash.
    const cashAcrossPhases =
      result.booking.totalCash +
      result.agreement.split.fromCash +
      result.keyCollection.split.fromCash +
      result.fees.agreementPhaseCash +
      result.fees.keyCollectionPhaseCash;
    expect(result.totalCashRequired).toBe(cashAcrossPhases);
    expect(result.fees.agreementPhaseCash).toBeGreaterThanOrEqual(0);
    expect(result.fees.keyCollectionPhaseCash).toBeGreaterThanOrEqual(0);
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
