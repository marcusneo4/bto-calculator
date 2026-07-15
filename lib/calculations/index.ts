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
import type { CalculatorInputs, CalculatorResult } from "./types";
import {
  DEFAULT_BANK_INTEREST_RATE_PERCENT,
  HDB_INTEREST_RATE_PERCENT,
  LTV_RATIO,
} from "./types";

/**
 * Runs the complete calculator pipeline.
 *
 * @param inputs - Validated non-negative calculator inputs.
 * @returns Full result including grant, timeline, fees, and MSR.
 * @throws Error when required numeric fields are negative.
 */
export function calculateBtoFinances(
  inputs: CalculatorInputs,
): CalculatorResult {
  assertNonNegative(inputs);

  const scPrPremium = getScPrPremium(inputs.citizenship);
  const effectivePurchasePrice = getEffectivePurchasePrice(
    inputs.estimatedPurchasePrice,
    inputs.citizenship,
  );
  const ehgGrant = lookupEhgGrant(inputs.combinedGrossMonthlyIncome);
  const netPurchasePrice = effectivePurchasePrice - ehgGrant;
  const loanAmount = effectivePurchasePrice * LTV_RATIO;

  const interestRatePercent =
    inputs.financing === "HDB"
      ? HDB_INTEREST_RATE_PERCENT
      : inputs.bankInterestRatePercent > 0
        ? inputs.bankInterestRatePercent
        : DEFAULT_BANK_INTEREST_RATE_PERCENT;

  const monthlyInstallment = calculateMonthlyInstallment(
    loanAmount,
    interestRatePercent,
    inputs.loanTenureYears,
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

  const totalCashRequired =
    booking.totalCash +
    agreement.split.fromCash +
    keyCollection.split.fromCash;
  const totalCpfUsed =
    agreement.split.fromCpf + keyCollection.split.fromCpf;
  const cashShortfall = Math.max(
    totalCashRequired - inputs.availableCashSavings,
    0,
  );

  const fees = calculateAncillaryFees(
    effectivePurchasePrice,
    inputs.flatType,
    loanAmount,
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

export { lookupEhgGrant } from "./ehg";
export {
  calculateAncillaryFees,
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
export * from "./types";
