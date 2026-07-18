/**
 * Age-dependent maximum loan tenure helpers (HDB / bank).
 * Source: knowledge/endowus-bto-finance-guide.md · HDB credit-to-finance rules.
 */

import type { FinancingOption } from "./types";
import {
  HDB_MAX_LOAN_TENURE_YEARS,
  BANK_MAX_LOAN_TENURE_YEARS,
  LOAN_AGE_CEILING,
  MIN_LOAN_TENURE_YEARS,
} from "./types";

/**
 * Average age of the two applicants (simple mean; HDB uses applicant average).
 *
 * @param applicant1Age - First applicant age in whole years.
 * @param applicant2Age - Second applicant age in whole years.
 * @returns Arithmetic mean age.
 */
export function averageApplicantAge(
  applicant1Age: number,
  applicant2Age: number,
): number {
  return (applicant1Age + applicant2Age) / 2;
}

/**
 * Absolute tenure cap for the financing pathway (before age adjustment).
 *
 * @param financing - HDB or bank loan.
 * @returns 25 (HDB) or 30 (bank).
 */
export function getFinancingTenureCap(financing: FinancingOption): number {
  return financing === "HDB"
    ? HDB_MAX_LOAN_TENURE_YEARS
    : BANK_MAX_LOAN_TENURE_YEARS;
}

/**
 * Maximum allowable loan tenure in whole years.
 * Shortest of financing cap and floor(65 − average applicant age).
 *
 * @param financing - HDB or bank loan.
 * @param applicant1Age - First applicant age in whole years.
 * @param applicant2Age - Second applicant age in whole years.
 * @returns Tenure years, never below MIN_LOAN_TENURE_YEARS when mathematically possible.
 */
export function calculateMaxLoanTenureYears(
  financing: FinancingOption,
  applicant1Age: number,
  applicant2Age: number,
): number {
  const avgAge = averageApplicantAge(applicant1Age, applicant2Age);
  const ageBased = Math.floor(LOAN_AGE_CEILING - avgAge);
  const capped = Math.min(getFinancingTenureCap(financing), ageBased);
  return Math.max(MIN_LOAN_TENURE_YEARS, capped);
}

/**
 * Clamps a requested tenure into the legal range for ages + financing.
 *
 * @param requestedTenureYears - User-selected tenure.
 * @param financing - HDB or bank loan.
 * @param applicant1Age - First applicant age.
 * @param applicant2Age - Second applicant age.
 * @returns Clamped whole-year tenure.
 */
export function clampLoanTenureYears(
  requestedTenureYears: number,
  financing: FinancingOption,
  applicant1Age: number,
  applicant2Age: number,
): number {
  const maxTenure = calculateMaxLoanTenureYears(
    financing,
    applicant1Age,
    applicant2Age,
  );
  const rounded = Math.round(requestedTenureYears);
  return Math.min(maxTenure, Math.max(MIN_LOAN_TENURE_YEARS, rounded));
}

/**
 * Younger applicant age — used for Deferred Income / Staggered Downpayment hints.
 *
 * @param applicant1Age - First applicant age.
 * @param applicant2Age - Second applicant age.
 * @returns Younger age.
 */
export function youngerApplicantAge(
  applicant1Age: number,
  applicant2Age: number,
): number {
  return Math.min(applicant1Age, applicant2Age);
}
