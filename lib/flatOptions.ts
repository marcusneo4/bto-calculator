/**
 * BTO flat type / size-class metadata for UI and fee lookups.
 */

import type { FlatType } from "./calculations/types";

export interface FlatTypeOption {
  value: FlatType;
  label: string;
  /** Typical approximate floor area band for planning context. */
  sizeLabel: string;
  /** Suggested mid-range purchase price for the slider default when switching type. */
  typicalPrice: number;
}

/**
 * Flat size classes shown in the calculator.
 * Size bands are approximate planning figures, not official HDB floor plans.
 */
export const FLAT_TYPE_OPTIONS: readonly FlatTypeOption[] = [
  {
    value: "TWO_ROOM_FLEXI",
    label: "2-room Flexi",
    sizeLabel: "~36–45 sqm",
    typicalPrice: 250_000,
  },
  {
    value: "THREE_ROOM",
    label: "3-room",
    sizeLabel: "~60–65 sqm",
    typicalPrice: 350_000,
  },
  {
    value: "FOUR_ROOM",
    label: "4-room",
    sizeLabel: "~90 sqm",
    typicalPrice: 450_000,
  },
  {
    value: "FIVE_ROOM",
    label: "5-room",
    sizeLabel: "~110 sqm",
    typicalPrice: 550_000,
  },
  {
    value: "EXECUTIVE",
    label: "Executive",
    sizeLabel: "~130 sqm",
    typicalPrice: 650_000,
  },
];
