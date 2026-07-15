/**
 * Enhanced CPF Housing Grant (EHG) lookup for first-timer households.
 * Source: CPF Board / Endowus guide (accurate as of 5 September 2024).
 */

interface EhgBand {
  maxIncome: number;
  grant: number;
}

/** Inclusive upper-bound income bands → grant amount. */
const EHG_BANDS: readonly EhgBand[] = [
  { maxIncome: 1500, grant: 120_000 },
  { maxIncome: 2000, grant: 110_000 },
  { maxIncome: 2500, grant: 105_000 },
  { maxIncome: 3000, grant: 95_000 },
  { maxIncome: 3500, grant: 90_000 },
  { maxIncome: 4000, grant: 80_000 },
  { maxIncome: 4500, grant: 70_000 },
  { maxIncome: 5000, grant: 65_000 },
  { maxIncome: 5500, grant: 55_000 },
  { maxIncome: 6000, grant: 50_000 },
  { maxIncome: 6500, grant: 40_000 },
  { maxIncome: 7000, grant: 30_000 },
  { maxIncome: 7500, grant: 25_000 },
  { maxIncome: 8000, grant: 20_000 },
  { maxIncome: 8500, grant: 10_000 },
  { maxIncome: 9000, grant: 5_000 },
];

/**
 * Returns the EHG amount for a combined gross monthly household income.
 *
 * @param combinedGrossMonthlyIncome - Average monthly household income (SGD).
 * @returns Grant amount in SGD; $0 when income is ≤ 0 or above $9,000.
 */
export function lookupEhgGrant(combinedGrossMonthlyIncome: number): number {
  if (combinedGrossMonthlyIncome <= 0) {
    return 0;
  }

  if (combinedGrossMonthlyIncome > 9000) {
    return 0;
  }

  for (const band of EHG_BANDS) {
    if (combinedGrossMonthlyIncome <= band.maxIncome) {
      return band.grant;
    }
  }

  return 0;
}
