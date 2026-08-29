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
 * Formats a plain number with thousands separators (no currency symbol).
 *
 * @param value - Numeric amount.
 * @param fractionDigits - Decimal places (default 0).
 * @returns Locale-formatted number string, e.g. `8,000`.
 */
export function formatGroupedNumber(
  value: number,
  fractionDigits = 0,
): string {
  return new Intl.NumberFormat("en-SG", {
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

/**
 * Builds an English possessive form of a personal name.
 *
 * @param name - Applicant display name (trimmed internally).
 * @returns Possessive string (e.g. `John's`, `James'`) or empty when blank.
 */
export function formatPossessiveName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return "";
  }

  return /s$/i.test(trimmed) ? `${trimmed}'` : `${trimmed}'s`;
}

/**
 * Age field label that personalizes with the applicant's name when present.
 *
 * @param name - Applicant display name.
 * @param index - 1-based applicant index used for the fallback label.
 * @returns Label such as `John's age` or `Applicant 1 age`.
 */
export function applicantAgeLabel(name: string, index: 1 | 2): string {
  const possessive = formatPossessiveName(name);
  return possessive ? `${possessive} age` : `Applicant ${index} age`;
}

/**
 * Print/PDF header title including applicant names when provided.
 *
 * @param applicant1Name - First applicant name.
 * @param applicant2Name - Second applicant name.
 * @returns Personalized or default estimate title.
 */
export function buildPrintTitle(
  applicant1Name: string,
  applicant2Name: string,
): string {
  const name1 = applicant1Name.trim();
  const name2 = applicant2Name.trim();

  if (name1 && name2) {
    return `BTO Financial Estimate — ${name1} & ${name2}`;
  }
  if (name1) {
    return `BTO Financial Estimate — ${name1}`;
  }
  if (name2) {
    return `BTO Financial Estimate — ${name2}`;
  }

  return "BTO Financial Estimate";
}
