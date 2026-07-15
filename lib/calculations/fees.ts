/**
 * Ancillary BTO acquisition fee calculations (legal, survey, loan stamp duty).
 */

import type { FlatType } from "./types";

/**
 * Computes HDB conveyancing legal fees (excluding GST) on purchase price.
 * Tiers: first $30k @ $0.90/$1k; next $30k @ $0.72/$1k; remainder @ $0.60/$1k.
 *
 * @param purchasePrice - Flat purchase price in SGD (excluding GST).
 * @returns Legal fee amount before GST.
 */
export function calculateLegalFees(purchasePrice: number): number {
  if (purchasePrice <= 0) {
    return 0;
  }

  const firstBand = Math.min(purchasePrice, 30_000);
  const secondBand = Math.min(Math.max(purchasePrice - 30_000, 0), 30_000);
  const remainder = Math.max(purchasePrice - 60_000, 0);

  const fee =
    (firstBand / 1000) * 0.9 +
    (secondBand / 1000) * 0.72 +
    (remainder / 1000) * 0.6;

  return Math.ceil(fee);
}

const SURVEY_FEE_BY_FLAT: Record<FlatType, number> = {
  TWO_ROOM_FLEXI: 163.5,
  THREE_ROOM: 231.6,
  FOUR_ROOM: 299.75,
  FIVE_ROOM: 354.25,
  EXECUTIVE: 408.75,
};

/**
 * Returns the survey fee for a flat type.
 *
 * @param flatType - Selected BTO flat type.
 * @returns Survey fee in SGD.
 */
export function getSurveyFee(flatType: FlatType): number {
  return SURVEY_FEE_BY_FLAT[flatType];
}

/**
 * Stamp duty on Deed of Assignment: 0.40% of loan amount, capped at $500.
 *
 * @param loanAmount - Total loan principal in SGD.
 * @returns Stamp duty in SGD.
 */
export function calculateLoanStampDuty(loanAmount: number): number {
  if (loanAmount <= 0) {
    return 0;
  }

  return Math.min(loanAmount * 0.004, 500);
}

/**
 * Aggregates ancillary fees for the results panel.
 *
 * @param purchasePrice - Effective purchase price used for legal fees.
 * @param flatType - Flat type for survey fee lookup.
 * @param loanAmount - Loan principal for stamp duty.
 */
export function calculateAncillaryFees(
  purchasePrice: number,
  flatType: FlatType,
  loanAmount: number,
) {
  const legalFees = calculateLegalFees(purchasePrice);
  const surveyFee = getSurveyFee(flatType);
  const loanStampDuty = calculateLoanStampDuty(loanAmount);

  return {
    legalFees,
    surveyFee,
    loanStampDuty,
    total: legalFees + surveyFee + loanStampDuty,
  };
}
