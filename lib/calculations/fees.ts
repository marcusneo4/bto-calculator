/**
 * Ancillary BTO acquisition fee calculations
 * (buyer's stamp duty, legal, survey, deed-of-assignment stamp duty).
 *
 * Sources: Endowus BTO guide / CPF Board / IRAS / HDB (as of Sep 2024).
 */

import type { FlatType } from "./types";

/**
 * IRAS Buyer's Stamp Duty (BSD) residential bands (from 15 Feb 2023).
 * Paid at signing of Agreement for Lease; scales with purchase price.
 */
const BUYER_STAMP_DUTY_BANDS: readonly { size: number; rate: number }[] = [
  { size: 180_000, rate: 0.01 },
  { size: 180_000, rate: 0.02 },
  { size: 640_000, rate: 0.03 },
  { size: 500_000, rate: 0.04 },
  { size: 1_500_000, rate: 0.05 },
  { size: Number.POSITIVE_INFINITY, rate: 0.06 },
];

/**
 * Computes Buyer's Stamp Duty (BSD) on the effective purchase price.
 *
 * @param purchasePrice - Flat purchase price in SGD (incl. SC/PR premium if any).
 * @returns BSD amount rounded to the nearest dollar.
 */
export function calculateBuyerStampDuty(purchasePrice: number): number {
  if (purchasePrice <= 0) {
    return 0;
  }

  let remaining = purchasePrice;
  let duty = 0;

  for (const band of BUYER_STAMP_DUTY_BANDS) {
    if (remaining <= 0) {
      break;
    }

    const taxable = Math.min(remaining, band.size);
    duty += taxable * band.rate;
    remaining -= taxable;
  }

  return Math.round(duty);
}

/**
 * Computes HDB conveyancing legal fees (excluding GST) on purchase price.
 * Tiers from Endowus/HDB: first $30k @ $0.90/$1k; next $30k @ $0.72/$1k;
 * remainder @ $0.60/$1k.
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
 * @param purchasePrice - Effective purchase price used for BSD and legal fees.
 * @param flatType - Flat type for survey fee lookup.
 * @param loanAmount - Loan principal for deed-of-assignment stamp duty.
 */
export function calculateAncillaryFees(
  purchasePrice: number,
  flatType: FlatType,
  loanAmount: number,
) {
  const buyerStampDuty = calculateBuyerStampDuty(purchasePrice);
  const legalFees = calculateLegalFees(purchasePrice);
  const surveyFee = getSurveyFee(flatType);
  const loanStampDuty = calculateLoanStampDuty(loanAmount);

  return {
    buyerStampDuty,
    legalFees,
    surveyFee,
    loanStampDuty,
    total: buyerStampDuty + legalFees + surveyFee + loanStampDuty,
  };
}
