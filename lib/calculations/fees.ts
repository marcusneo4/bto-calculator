/**

 * Ancillary BTO acquisition fee calculations

 * (buyer's stamp duty, legal, survey, deed-of-assignment stamp duty).

 *

 * CPF OA eligibility follows CPF Board guidance for BTO (under construction):

 * BSD, legal fees, transaction/lodgment fees, and deed-of-assignment stamp duty

 * may be paid from OA when a CPF charge can be lodged. Survey fee is cash-only.

 *

 * Sources: CPF Board / IRAS / HDB (as of Sep 2024).

 */



import type { AncillaryFees, FeePaymentSplit, FlatType } from "./types";

import {

  CPF_BANK_TRANSACTION_FEE,

  CPF_LODGMENT_FEE,

} from "./types";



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

 * SLA lodgment + lawyer bank transaction fees for CPF disbursement.

 *

 * @returns Combined estimated CPF transaction and lodgment fees.

 */

export function calculateCpfTransactionAndLodgmentFees(): number {

  return CPF_LODGMENT_FEE + CPF_BANK_TRANSACTION_FEE;

}



/**

 * Allocates one fee line from remaining CPF OA, with any shortfall as cash.

 *

 * @param amount - Fee amount due.

 * @param cpfAvailable - Remaining CPF OA balance.

 * @returns Split and remaining CPF after this fee.

 */

export function allocateFeeFromCpf(

  amount: number,

  cpfAvailable: number,

): { split: FeePaymentSplit; remainingCpf: number } {

  const safeAmount = Math.max(amount, 0);

  const safeCpf = Math.max(cpfAvailable, 0);

  const fromCpf = Math.min(safeCpf, safeAmount);

  const fromCash = safeAmount - fromCpf;



  return {

    split: { amount: safeAmount, fromCpf, fromCash },

    remainingCpf: safeCpf - fromCpf,

  };

}



/**

 * Builds a fee line that is not CPF-eligible (100% cash).

 *

 * @param amount - Fee amount due.

 */

export function buildCashOnlyFeeSplit(amount: number): FeePaymentSplit {

  const safeAmount = Math.max(amount, 0);

  return { amount: safeAmount, fromCpf: 0, fromCash: safeAmount };

}



/**

 * Aggregates ancillary fees and allocates CPF OA across CPF-eligible lines.

 *

 * Allocation order (BTO under-construction path):

 * 1. Agreement phase — BSD, legal fees, CPF transaction/lodgment (after agreement downpayment).

 * 2. Key collection — loan stamp duty from remaining OA (survey fee stays cash-only).

 *

 * @param purchasePrice - Effective purchase price used for BSD and legal fees.

 * @param flatType - Flat type for survey fee lookup.

 * @param loanAmount - Loan principal for deed-of-assignment stamp duty.

 * @param cpfAfterAgreementDownpayment - Remaining OA after agreement downpayment.

 * @param cpfAfterKeyCollectionDownpayment - Remaining OA after key-collection downpayment.

 */

export function calculateAncillaryFees(

  purchasePrice: number,

  flatType: FlatType,

  loanAmount: number,

  cpfAfterAgreementDownpayment = 0,

  cpfAfterKeyCollectionDownpayment = 0,

): AncillaryFees {

  const buyerStampDuty = calculateBuyerStampDuty(purchasePrice);

  const legalFees = calculateLegalFees(purchasePrice);

  const surveyFee = getSurveyFee(flatType);

  const loanStampDuty = calculateLoanStampDuty(loanAmount);

  const cpfTransactionAndLodgmentFees = calculateCpfTransactionAndLodgmentFees();



  let remainingCpf = Math.max(cpfAfterAgreementDownpayment, 0);



  const bsdAllocation = allocateFeeFromCpf(buyerStampDuty, remainingCpf);

  remainingCpf = bsdAllocation.remainingCpf;



  const legalAllocation = allocateFeeFromCpf(legalFees, remainingCpf);

  remainingCpf = legalAllocation.remainingCpf;



  const txnAllocation = allocateFeeFromCpf(

    cpfTransactionAndLodgmentFees,

    remainingCpf,

  );



  const surveySplit = buildCashOnlyFeeSplit(surveyFee);



  const loanAllocation = allocateFeeFromCpf(

    loanStampDuty,

    Math.max(cpfAfterKeyCollectionDownpayment, 0),

  );



  const agreementPhaseCash =

    bsdAllocation.split.fromCash +

    legalAllocation.split.fromCash +

    txnAllocation.split.fromCash;



  const keyCollectionPhaseCash =

    surveySplit.fromCash + loanAllocation.split.fromCash;



  return {

    buyerStampDuty,

    legalFees,

    surveyFee,

    loanStampDuty,

    cpfTransactionAndLodgmentFees,

    total:

      buyerStampDuty +

      legalFees +

      surveyFee +

      loanStampDuty +

      cpfTransactionAndLodgmentFees,

    splits: {

      buyerStampDuty: bsdAllocation.split,

      legalFees: legalAllocation.split,

      surveyFee: surveySplit,

      loanStampDuty: loanAllocation.split,

      cpfTransactionAndLodgmentFees: txnAllocation.split,

    },

    agreementPhaseCash,

    keyCollectionPhaseCash,

  };

}


