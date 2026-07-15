/**
 * Mortgage amortization and Mortgage Servicing Ratio (MSR) checks.
 */

import {
  MSR_LIMIT,
  type MsrStatus,
} from "./types";

/**
 * Computes the fixed monthly mortgage installment (standard amortization).
 *
 * @param principal - Loan principal in SGD.
 * @param annualRatePercent - Annual interest rate as a percent (e.g. 2.6).
 * @param tenureYears - Loan tenure in whole years.
 * @returns Monthly installment in SGD.
 */
export function calculateMonthlyInstallment(
  principal: number,
  annualRatePercent: number,
  tenureYears: number,
): number {
  if (principal <= 0 || tenureYears <= 0) {
    return 0;
  }

  const months = tenureYears * 12;
  const monthlyRate = annualRatePercent / 100 / 12;

  if (monthlyRate === 0) {
    return principal / months;
  }

  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

/**
 * Computes MSR = monthlyInstallment / combinedGrossMonthlyIncome.
 *
 * @param monthlyInstallment - Estimated monthly mortgage payment.
 * @param combinedGrossMonthlyIncome - Household gross monthly income.
 * @returns Ratio (0–1+) or null when income is zero.
 */
export function calculateMsr(
  monthlyInstallment: number,
  combinedGrossMonthlyIncome: number,
): number | null {
  if (combinedGrossMonthlyIncome <= 0) {
    return null;
  }

  return monthlyInstallment / combinedGrossMonthlyIncome;
}

/**
 * Maps an MSR value to Pass / Warning / N/A.
 *
 * @param msr - Computed MSR or null.
 * @returns Status for the affordability badge.
 */
export function getMsrStatus(msr: number | null): MsrStatus {
  if (msr === null) {
    return "na";
  }

  return msr <= MSR_LIMIT ? "pass" : "warning";
}
