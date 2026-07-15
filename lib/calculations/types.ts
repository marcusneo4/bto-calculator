/**
 * Shared domain types for the BTO Financial Calculator.
 */

/** Citizenship pairing for the BTO application. */
export type Citizenship = "SC_SC" | "SC_PR";

/**
 * HDB flat type / size class used for option fee and survey fee.
 * Approximate internal floor areas shown in the UI for planning context.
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
  /** Loan tenure in whole years (5–30). */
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
 * Ancillary acquisition fees.
 */
export interface AncillaryFees {
  legalFees: number;
  surveyFee: number;
  loanStampDuty: number;
  total: number;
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
export const DEFAULT_LOAN_TENURE_YEARS = 25;
export const MIN_LOAN_TENURE_YEARS = 5;
export const MAX_LOAN_TENURE_YEARS = 30;
export const MSR_LIMIT = 0.3;
export const LTV_RATIO = 0.75;
export const APPLICATION_FEE = 10;
export const SC_PR_PREMIUM = 10_000;
