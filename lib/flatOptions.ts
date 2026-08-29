/**
 * BTO flat type metadata, income ceilings, and UI eligibility helpers.
 */

import type { FlatType } from "./calculations/types";

/** 2-room Flexi household income ceiling (SGD / month). */
export const TWO_ROOM_INCOME_CEILING = 7_000;

/** Core BTO household income ceiling (SGD / month). */
export const BTO_INCOME_CEILING = 16_000;

/** Enhanced CPF Housing Grant income ceiling (SGD / month). */
export const EHG_INCOME_CEILING = 9_000;

/** Income slider upper bound so users can exceed the BTO ceiling. */
export const INCOME_SLIDER_MAX = 20_000;

export interface FlatTypeOption {
  value: FlatType;
  label: string;
  /** Suggested mid-range purchase price when switching type. */
  typicalPrice: number;
  /** Short hint shown under the label (not floor area). */
  hint: string;
  /** Max combined gross monthly income eligible for this flat type. */
  incomeCeiling: number;
}

/**
 * Flat types shown in the calculator (individual option metadata).
 */
export const FLAT_TYPE_OPTIONS: readonly FlatTypeOption[] = [
  {
    value: "TWO_ROOM_FLEXI",
    label: "2-room Flexi",
    typicalPrice: 250_000,
    hint: "$500 option fee",
    incomeCeiling: TWO_ROOM_INCOME_CEILING,
  },
  {
    value: "THREE_ROOM",
    label: "3-room",
    typicalPrice: 350_000,
    hint: "$1,000 option fee",
    incomeCeiling: BTO_INCOME_CEILING,
  },
  {
    value: "FOUR_ROOM",
    label: "4-room",
    typicalPrice: 450_000,
    hint: "$2,000 option fee",
    incomeCeiling: BTO_INCOME_CEILING,
  },
  {
    value: "FIVE_ROOM",
    label: "5-room",
    typicalPrice: 550_000,
    hint: "$2,000 option fee",
    incomeCeiling: BTO_INCOME_CEILING,
  },
  {
    value: "EXECUTIVE",
    label: "Executive",
    typicalPrice: 650_000,
    hint: "$2,000 option fee",
    incomeCeiling: BTO_INCOME_CEILING,
  },
];

/** Flat types that share the $2,000 option fee (4-room and bigger). */
export const LARGE_FLAT_TYPES: readonly FlatType[] = [
  "FOUR_ROOM",
  "FIVE_ROOM",
  "EXECUTIVE",
];

/** Shared option-fee label for the large-flat visual group. */
export const LARGE_FLAT_OPTION_FEE_LABEL = "$2,000 option fee";

/**
 * Returns whether a flat type is in the $2,000 option-fee group.
 *
 * @param flatType - Concrete HDB flat type.
 * @returns True for 4-room, 5-room, or Executive.
 */
export function isLargeFlatType(flatType: FlatType): boolean {
  return (LARGE_FLAT_TYPES as readonly FlatType[]).includes(flatType);
}

/**
 * Returns whether a flat type is income-eligible.
 *
 * @param flatType - Concrete HDB flat type.
 * @param combinedGrossMonthlyIncome - Household gross monthly income.
 * @returns True when income is within that flat's ceiling.
 */
export function isFlatTypeEligible(
  flatType: FlatType,
  combinedGrossMonthlyIncome: number,
): boolean {
  const option = FLAT_TYPE_OPTIONS.find((item) => item.value === flatType);
  if (!option) return false;
  return combinedGrossMonthlyIncome <= option.incomeCeiling;
}

/**
 * Explains why a flat type is disabled for the given income.
 *
 * @param flatType - Concrete HDB flat type.
 * @param combinedGrossMonthlyIncome - Household gross monthly income.
 * @returns Reason string, or null when the type is eligible.
 */
export function getFlatDisableReason(
  flatType: FlatType,
  combinedGrossMonthlyIncome: number,
): string | null {
  if (isFlatTypeEligible(flatType, combinedGrossMonthlyIncome)) {
    return null;
  }

  if (combinedGrossMonthlyIncome > BTO_INCOME_CEILING) {
    return `Disabled: Income exceeds $${BTO_INCOME_CEILING.toLocaleString("en-SG")} BTO ceiling`;
  }

  if (flatType === "TWO_ROOM_FLEXI") {
    return `Disabled: Income exceeds $${TWO_ROOM_INCOME_CEILING.toLocaleString("en-SG")} ceiling`;
  }

  return `Disabled: Income exceeds eligibility limit`;
}

/**
 * Picks the first income-eligible flat type, preferring the current selection.
 *
 * @param currentFlatType - Currently selected flat type.
 * @param combinedGrossMonthlyIncome - Household gross monthly income.
 * @returns Eligible flat type, or null when none are eligible (income > $16k).
 */
export function resolveEligibleFlatType(
  currentFlatType: FlatType,
  combinedGrossMonthlyIncome: number,
): FlatType | null {
  if (isFlatTypeEligible(currentFlatType, combinedGrossMonthlyIncome)) {
    return currentFlatType;
  }

  const fallback = FLAT_TYPE_OPTIONS.find((option) =>
    isFlatTypeEligible(option.value, combinedGrossMonthlyIncome),
  );

  return fallback?.value ?? null;
}

/**
 * Looks up flat option metadata by type.
 *
 * @param flatType - Concrete HDB flat type.
 * @returns Matching option or undefined.
 */
export function getFlatTypeOption(
  flatType: FlatType,
): FlatTypeOption | undefined {
  return FLAT_TYPE_OPTIONS.find((option) => option.value === flatType);
}
