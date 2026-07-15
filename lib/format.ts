/**
 * Formats SGD amounts for display.
 *
 * @param value - Numeric amount.
 * @param fractionDigits - Decimal places (default 0 for whole dollars; fees may use 2).
 * @returns Locale-formatted currency string.
 */
export function formatSgd(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("en-SG", {
    style: "currency",
    currency: "SGD",
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/**
 * Formats a ratio as a percentage string.
 *
 * @param ratio - Value such as 0.25 for 25%.
 * @returns Percentage with one decimal place.
 */
export function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1)}%`;
}
