/**
 * Shared domain types for the BTO Financial Calculator.
 */

/** Citizenship pairing for the BTO application. */
export type Citizenship = "SC_SC" | "SC_PR";

/**
 * HDB flat type used for option fee and survey fee lookups.
 */
export type FlatType =
  | "TWO_ROOM_FLEXI"
  | "THREE_ROOM"
  | "FOUR_ROOM"
  | "FIVE_ROOM"
  | "EXECUTIVE";

/** Financing pathway (both capped at 75% LTV). */
export type FinancingOption = "HDB" | "BANK";

/**
 * User-facing calculator inputs.
 */
export interface CalculatorInputs {
  citizenship: Citizenship;
  combinedGrossMonthlyIncome: number;
  flatType: FlatType;
  estimatedPurchasePrice: number;
  financing: FinancingOption;
  combinedCpfOaBalance: number;
  availableCashSavings: number;
  /** First applicant age in whole years (affects max loan tenure). */
  applicant1Age: number;
  /** Second applicant age in whole years (affects max loan tenure). */
  applicant2Age: number;
  /** Loan tenure in whole years (clamped by age + financing rules). */
  loanTenureYears: number;
  /** Annual bank interest rate as a percentage (e.g. 3.5). Ignored for HDB. */
  bankInterestRatePercent: number;
}

/**
 * CPF vs cash split for a payment requirement.
 */
export interface PaymentSplit {
  fromCpf: number;
  fromCash: number;
  fromGrant: number;
  remainingCpfAfter: number;
}

/**
 * Phase 1: flat booking cash outflows.
 */
export interface BookingPhase {
  optionFee: number;
  applicationFee: number;
  totalCash: number;
}

/**
 * Phase 2 / 3 downpayment breakdown.
 */
export interface DownpaymentPhase {
  label: string;
  percentOfPrice: number;
  amountDue: number;
  split: PaymentSplit;
  /** Bank pathway only: mandatory cash portion of the agreement phase. */
  mandatoryCash?: number;
  /** Bank pathway only: flexible CPF/cash portion of the agreement phase. */
  flexiblePortion?: number;
}

/**
 * CPF vs cash split for a single fee line item.
 */
export interface FeePaymentSplit {
  amount: number;
  fromCpf: number;
  fromCash: number;
}

/**
 * Ancillary acquisition fees with CPF OA allocation per CPF Board rules.
 *
 * CPF-eligible (BTO / under construction): BSD, legal fees, transaction &
 * lodgment fees, and deed-of-assignment stamp duty. Survey fee is cash-only.
 */
export interface AncillaryFees {
  /** Buyer's Stamp Duty (BSD) on purchase price — paid at Agreement for Lease. */
  buyerStampDuty: number;
  /** HDB conveyancing legal fees (excl. GST). */
  legalFees: number;
  surveyFee: number;
  /** Deed of Assignment stamp duty: 0.4% of loan, capped at $500. */
  loanStampDuty: number;
  /** SLA lodgment + lawyer bank transaction fees for CPF disbursement. */
  cpfTransactionAndLodgmentFees: number;
  total: number;
  /** Per-line CPF vs cash splits after sequential OA allocation. */
  splits: {
    buyerStampDuty: FeePaymentSplit;
    legalFees: FeePaymentSplit;
    surveyFee: FeePaymentSplit;
    loanStampDuty: FeePaymentSplit;
    cpfTransactionAndLodgmentFees: FeePaymentSplit;
  };
  /** Cash still needed for agreement-phase fees (after CPF offsets). */
  agreementPhaseCash: number;
  /** Cash still needed for key-collection fees (after CPF offsets). */
  keyCollectionPhaseCash: number;
}

/** MSR affordability status. */
export type MsrStatus = "pass" | "warning" | "na";

/**
 * Full calculator result payload.
 */
export interface CalculatorResult {
  scPrPremium: number;
  effectivePurchasePrice: number;
  ehgGrant: number;
  netPurchasePrice: number;
  loanAmount: number;
  interestRatePercent: number;
  monthlyInstallment: number;
  msr: number | null;
  msrStatus: MsrStatus;
  /** Average of applicant ages used for tenure capping. */
  averageApplicantAge: number;
  /** Max tenure allowed for current ages + financing. */
  maxLoanTenureYears: number;
  /** Tenure actually used after clamping. */
  loanTenureYears: number;
  booking: BookingPhase;
  agreement: DownpaymentPhase;
  keyCollection: DownpaymentPhase;
  totalCashRequired: number;
  totalCpfUsed: number;
  cashShortfall: number;
  fees: AncillaryFees;
}

export const HDB_INTEREST_RATE_PERCENT = 2.6;
export const DEFAULT_BANK_INTEREST_RATE_PERCENT = 3.5;
/** Bank interest rate slider floor (percent p.a.). */
export const MIN_BANK_INTEREST_RATE_PERCENT = 0;
/** Bank interest rate slider ceiling (percent p.a.). */
export const MAX_BANK_INTEREST_RATE_PERCENT = 7;
/** Default applicant ages (young first-timer couple baseline). */
export const DEFAULT_APPLICANT_AGE = 25;
export const MIN_APPLICANT_AGE = 21;
export const MAX_APPLICANT_AGE = 65;
/**
 * Legacy HDB financing label cap (years). HDB slider max is age-based only:
 * floor(65 − average applicant age). Kept for bank-cap helpers / copy.
 */
export const HDB_MAX_LOAN_TENURE_YEARS = 25;
/** Bank loan absolute tenure cap for HDB flats (years). */
export const BANK_MAX_LOAN_TENURE_YEARS = 30;
/** Loans are sized to finish by this age under the standard LTV path. */
export const LOAN_AGE_CEILING = 65;
export const DEFAULT_LOAN_TENURE_YEARS = 25;
/** Bank (and absolute fallback) minimum loan tenure when age allows it. */
export const MIN_LOAN_TENURE_YEARS = 5;
/** HDB pathway minimum tenure (clamped down when age max is lower). */
export const HDB_MIN_LOAN_TENURE_YEARS = 25;
/** Absolute UI slider ceiling — youngest couple age-based HDB max is 65−21. */
export const MAX_LOAN_TENURE_YEARS = LOAN_AGE_CEILING - MIN_APPLICANT_AGE;
export const MSR_LIMIT = 0.3;
export const LTV_RATIO = 0.75;
export const APPLICATION_FEE = 10;
export const SC_PR_PREMIUM = 10_000;
/** SLA lodgment fee for CPF charge registration (approx.). */
export const CPF_LODGMENT_FEE = 38.3;
/** Lawyer-appointed bank transaction fee for CPF disbursement (approx.). */
export const CPF_BANK_TRANSACTION_FEE = 54;
/** Younger-applicant age cutoff for Deferred Income / Staggered Downpayment hints. */
export const YOUNG_COUPLE_AGE_CUTOFF = 30;
