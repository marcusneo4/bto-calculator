/**
 * BTO booking fees and staged downpayment splits (HDB vs bank, 75% LTV).
 */

import type {
  BookingPhase,
  Citizenship,
  DownpaymentPhase,
  FinancingOption,
  FlatType,
  PaymentSplit,
} from "./types";
import { APPLICATION_FEE, SC_PR_PREMIUM } from "./types";

const OPTION_FEE_BY_FLAT: Record<FlatType, number> = {
  TWO_ROOM_FLEXI: 500,
  THREE_ROOM: 1000,
  FOUR_ROOM: 2000,
  FIVE_ROOM: 2000,
  EXECUTIVE: 2000,
};

/**
 * Returns the SC/PR citizenship premium applied to purchase price.
 *
 * @param citizenship - Applicant citizenship pairing.
 */
export function getScPrPremium(citizenship: Citizenship): number {
  return citizenship === "SC_PR" ? SC_PR_PREMIUM : 0;
}

/**
 * Effective purchase price including SC/PR premium when applicable.
 *
 * @param estimatedPurchasePrice - User-estimated flat price.
 * @param citizenship - Applicant citizenship pairing.
 */
export function getEffectivePurchasePrice(
  estimatedPurchasePrice: number,
  citizenship: Citizenship,
): number {
  return estimatedPurchasePrice + getScPrPremium(citizenship);
}

/**
 * Builds Phase 1 booking cash requirement (option fee + application fee).
 *
 * @param flatType - Selected flat type.
 */
export function buildBookingPhase(flatType: FlatType): BookingPhase {
  const optionFee = OPTION_FEE_BY_FLAT[flatType];
  return {
    optionFee,
    applicationFee: APPLICATION_FEE,
    totalCash: optionFee + APPLICATION_FEE,
  };
}

/**
 * Allocates an amount using CPF OA first, then cash for any shortfall.
 *
 * @param amountDue - Total amount required for the phase.
 * @param cpfAvailable - Remaining CPF OA balance.
 * @returns Split plus remaining CPF after allocation.
 */
export function allocateCpfThenCash(
  amountDue: number,
  cpfAvailable: number,
): PaymentSplit {
  const fromCpf = Math.min(Math.max(cpfAvailable, 0), Math.max(amountDue, 0));
  const fromCash = Math.max(amountDue - fromCpf, 0);

  return {
    fromCpf,
    fromCash,
    fromGrant: 0,
    remainingCpfAfter: Math.max(cpfAvailable - fromCpf, 0),
  };
}

/**
 * Allocates key-collection downpayment using grant first, then CPF, then cash.
 *
 * @param amountDue - Key collection downpayment amount.
 * @param cpfAvailable - Remaining CPF OA after prior phases.
 * @param grantAvailable - EHG grant available at key collection.
 */
export function allocateGrantCpfThenCash(
  amountDue: number,
  cpfAvailable: number,
  grantAvailable: number,
): PaymentSplit {
  const fromGrant = Math.min(Math.max(grantAvailable, 0), Math.max(amountDue, 0));
  const afterGrant = amountDue - fromGrant;
  const fromCpf = Math.min(Math.max(cpfAvailable, 0), afterGrant);
  const fromCash = Math.max(afterGrant - fromCpf, 0);

  return {
    fromCpf,
    fromCash,
    fromGrant,
    remainingCpfAfter: Math.max(cpfAvailable - fromCpf, 0),
  };
}

/**
 * Computes Agreement for Lease and Key Collection phases for the chosen loan path.
 *
 * @param financing - HDB or bank financing.
 * @param effectivePrice - Purchase price including SC/PR premium.
 * @param combinedCpfOaBalance - Combined CPF OA at start.
 * @param ehgGrant - EHG amount applied at key collection.
 */
export function buildDownpaymentPhases(
  financing: FinancingOption,
  effectivePrice: number,
  combinedCpfOaBalance: number,
  ehgGrant: number,
): { agreement: DownpaymentPhase; keyCollection: DownpaymentPhase } {
  if (financing === "HDB") {
    const agreementAmount = effectivePrice * 0.05;
    const agreementSplit = allocateCpfThenCash(
      agreementAmount,
      combinedCpfOaBalance,
    );

    const keyAmount = effectivePrice * 0.2;
    const keySplit = allocateGrantCpfThenCash(
      keyAmount,
      agreementSplit.remainingCpfAfter,
      ehgGrant,
    );

    return {
      agreement: {
        label: "Signing of Agreement for Lease",
        percentOfPrice: 5,
        amountDue: agreementAmount,
        split: agreementSplit,
      },
      keyCollection: {
        label: "Key Collection",
        percentOfPrice: 20,
        amountDue: keyAmount,
        split: keySplit,
      },
    };
  }

  const mandatoryCash = effectivePrice * 0.05;
  const flexiblePortion = effectivePrice * 0.05;
  const flexibleSplit = allocateCpfThenCash(
    flexiblePortion,
    combinedCpfOaBalance,
  );

  const agreementSplit: PaymentSplit = {
    fromCpf: flexibleSplit.fromCpf,
    fromCash: mandatoryCash + flexibleSplit.fromCash,
    fromGrant: 0,
    remainingCpfAfter: flexibleSplit.remainingCpfAfter,
  };

  const keyAmount = effectivePrice * 0.15;
  const keySplit = allocateGrantCpfThenCash(
    keyAmount,
    agreementSplit.remainingCpfAfter,
    ehgGrant,
  );

  return {
    agreement: {
      label: "Signing of Agreement for Lease",
      percentOfPrice: 10,
      amountDue: mandatoryCash + flexiblePortion,
      split: agreementSplit,
      mandatoryCash,
      flexiblePortion,
    },
    keyCollection: {
      label: "Key Collection",
      percentOfPrice: 15,
      amountDue: keyAmount,
      split: keySplit,
    },
  };
}
