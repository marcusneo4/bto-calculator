/**
 * Orchestrates the full BTO financial calculation from validated inputs.
 */

import { lookupEhgGrant } from "./ehg";
import {
  buildBookingPhase,
  buildDownpaymentPhases,
  getEffectivePurchasePrice,
  getScPrPremium,
} from "./downpayment";
import { calculateAncillaryFees } from "./fees";
import {
  calculateMonthlyInstallment,
  calculateMsr,
  getMsrStatus,
} from "./mortgage";
import {
  averageApplicantAge,
  calculateMaxLoanTenureYears,
  clampLoanTenureYears,
} from "./tenure";
import type { CalculatorInputs, CalculatorResult } from "./types";
import {
  DEFAULT_BANK_INTEREST_RATE_PERCENT,
  HDB_INTEREST_RATE_PERCENT,
  LTV_RATIO,
  MAX_APPLICANT_AGE,
  MIN_APPLICANT_AGE,
} from "./types";

/**
 * Runs the complete calculator pipeline.
 *
 * @param inputs - Validated non-negative calculator inputs.
 * @returns Full result including grant, timeline, fees, and MSR.
 * @throws Error when required numeric fields are negative or ages are out of range.
 */
export function calculateBtoFinances(
  inputs: CalculatorInputs,
): CalculatorResult {
  assertNonNegative(inputs);
  assertApplicantAges(inputs);

  const scPrPremium = getScPrPremium(inputs.citizenship);
  const effectivePurchasePrice = getEffectivePurchasePrice(
    inputs.estimatedPurchasePrice,
    inputs.citizenship,
  );
  const ehgGrant = lookupEhgGrant(inputs.combinedGrossMonthlyIncome);
  const netPurchasePrice = effectivePurchasePrice - ehgGrant;
  const loanAmount = effectivePurchasePrice * LTV_RATIO;

  const avgAge = averageApplicantAge(
    inputs.applicant1Age,
    inputs.applicant2Age,
  );
  const maxLoanTenureYears = calculateMaxLoanTenureYears(
    inputs.financing,
    inputs.applicant1Age,
    inputs.applicant2Age,
  );
  const loanTenureYears = clampLoanTenureYears(
    inputs.loanTenureYears,
    inputs.financing,
    inputs.applicant1Age,
    inputs.applicant2Age,
  );

  const interestRatePercent =
    inputs.financing === "HDB"
      ? HDB_INTEREST_RATE_PERCENT
      : Number.isFinite(inputs.bankInterestRatePercent)
        ? inputs.bankInterestRatePercent
        : DEFAULT_BANK_INTEREST_RATE_PERCENT;

  const monthlyInstallment = calculateMonthlyInstallment(
    loanAmount,
    interestRatePercent,
    loanTenureYears,
  );
  const msr = calculateMsr(
    monthlyInstallment,
    inputs.combinedGrossMonthlyIncome,
  );
  const msrStatus = getMsrStatus(msr);

  const booking = buildBookingPhase(inputs.flatType);
  const { agreement, keyCollection } = buildDownpaymentPhases(
    inputs.financing,
    effectivePurchasePrice,
    inputs.combinedCpfOaBalance,
    ehgGrant,
  );

  const fees = calculateAncillaryFees(
    effectivePurchasePrice,
    inputs.flatType,
    loanAmount,
    agreement.split.remainingCpfAfter,
    keyCollection.split.remainingCpfAfter,
  );

  const totalCashRequired =
    booking.totalCash +
    agreement.split.fromCash +
    keyCollection.split.fromCash +
    fees.agreementPhaseCash +
    fees.keyCollectionPhaseCash;

  const totalCpfUsed =
    agreement.split.fromCpf +
    keyCollection.split.fromCpf +
    fees.splits.buyerStampDuty.fromCpf +
    fees.splits.legalFees.fromCpf +
    fees.splits.cpfTransactionAndLodgmentFees.fromCpf +
    fees.splits.loanStampDuty.fromCpf;

  const cashShortfall = Math.max(
    totalCashRequired - inputs.availableCashSavings,
    0,
  );

  return {
    scPrPremium,
    effectivePurchasePrice,
    ehgGrant,
    netPurchasePrice,
    loanAmount,
    interestRatePercent,
    monthlyInstallment,
    msr,
    msrStatus,
    averageApplicantAge: avgAge,
    maxLoanTenureYears,
    loanTenureYears,
    booking,
    agreement,
    keyCollection,
    totalCashRequired,
    totalCpfUsed,
    cashShortfall,
    fees,
  };
}

function assertNonNegative(inputs: CalculatorInputs): void {
  const fields: Array<[string, number]> = [
    ["combinedGrossMonthlyIncome", inputs.combinedGrossMonthlyIncome],
    ["estimatedPurchasePrice", inputs.estimatedPurchasePrice],
    ["combinedCpfOaBalance", inputs.combinedCpfOaBalance],
    ["availableCashSavings", inputs.availableCashSavings],
    ["loanTenureYears", inputs.loanTenureYears],
    ["bankInterestRatePercent", inputs.bankInterestRatePercent],
  ];

  for (const [name, value] of fields) {
    if (value < 0) {
      throw new Error(
        `[calculateBtoFinances] ${name} must be non-negative, received ${value}`,
      );
    }
  }
}

function assertApplicantAges(inputs: CalculatorInputs): void {
  for (const [name, value] of [
    ["applicant1Age", inputs.applicant1Age],
    ["applicant2Age", inputs.applicant2Age],
  ] as const) {
    if (
      !Number.isInteger(value) ||
      value < MIN_APPLICANT_AGE ||
      value > MAX_APPLICANT_AGE
    ) {
      throw new Error(
        `[calculateBtoFinances] ${name} must be an integer from ${MIN_APPLICANT_AGE} to ${MAX_APPLICANT_AGE}, received ${value}`,
      );
    }
  }
}

export { lookupEhgGrant } from "./ehg";
export {
  calculateAncillaryFees,
  allocateFeeFromCpf,
  buildCashOnlyFeeSplit,
  calculateBuyerStampDuty,
  calculateCpfTransactionAndLodgmentFees,
  calculateLegalFees,
  calculateLoanStampDuty,
  getSurveyFee,
} from "./fees";
export {
  calculateMonthlyInstallment,
  calculateMsr,
  getMsrStatus,
} from "./mortgage";
export {
  allocateCpfThenCash,
  allocateGrantCpfThenCash,
  buildBookingPhase,
  buildDownpaymentPhases,
  getEffectivePurchasePrice,
} from "./downpayment";
export {
  averageApplicantAge,
  calculateMaxLoanTenureYears,
  clampLoanTenureYears,
  getFinancingTenureCap,
  getFinancingTenureFloor,
  getMinLoanTenureYears,
  youngerApplicantAge,
} from "./tenure";
export * from "./types";
