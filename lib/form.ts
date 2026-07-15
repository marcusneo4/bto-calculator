/**
 * Form state helpers and field validation for the calculator UI.
 */

import {
  DEFAULT_BANK_INTEREST_RATE_PERCENT,
  DEFAULT_LOAN_TENURE_YEARS,
  MAX_LOAN_TENURE_YEARS,
  MIN_LOAN_TENURE_YEARS,
  type CalculatorInputs,
  type Citizenship,
  type FinancingOption,
  type FlatType,
} from "./calculations";

export interface FormState {
  citizenship: Citizenship;
  combinedGrossMonthlyIncome: string;
  flatType: FlatType;
  estimatedPurchasePrice: string;
  financing: FinancingOption;
  combinedCpfOaBalance: string;
  availableCashSavings: string;
  loanTenureYears: string;
  bankInterestRatePercent: string;
}

export type FormErrors = Partial<
  Record<
    | "combinedGrossMonthlyIncome"
    | "estimatedPurchasePrice"
    | "combinedCpfOaBalance"
    | "availableCashSavings"
    | "loanTenureYears"
    | "bankInterestRatePercent",
    string
  >
>;

/** Default slider / form baseline values. */
export const DEFAULT_INCOME = 6000;
export const DEFAULT_PRICE = 450_000;
export const DEFAULT_CPF_OA = 50_000;
export const DEFAULT_CASH = 20_000;

/**
 * Baseline form values for Clear/reset (slider-ready defaults).
 */
export function createDefaultFormState(): FormState {
  return {
    citizenship: "SC_SC",
    combinedGrossMonthlyIncome: String(DEFAULT_INCOME),
    flatType: "FOUR_ROOM",
    estimatedPurchasePrice: String(DEFAULT_PRICE),
    financing: "HDB",
    combinedCpfOaBalance: String(DEFAULT_CPF_OA),
    availableCashSavings: String(DEFAULT_CASH),
    loanTenureYears: String(DEFAULT_LOAN_TENURE_YEARS),
    bankInterestRatePercent: String(DEFAULT_BANK_INTEREST_RATE_PERCENT),
  };
}

function parseNonNegative(
  raw: string,
  label: string,
): { value: number; error?: string } {
  if (raw.trim() === "") {
    return { value: 0, error: `${label} is required.` };
  }

  const value = Number(raw);
  if (Number.isNaN(value)) {
    return { value: 0, error: `${label} must be a number.` };
  }

  if (value < 0) {
    return { value, error: `${label} cannot be negative.` };
  }

  return { value };
}

/**
 * Validates form strings and returns typed inputs when valid.
 *
 * @param form - Raw string form state.
 * @returns Errors map and optional parsed inputs.
 */
export function validateFormState(form: FormState): {
  errors: FormErrors;
  inputs: CalculatorInputs | null;
} {
  const errors: FormErrors = {};

  const income = parseNonNegative(
    form.combinedGrossMonthlyIncome,
    "Combined gross monthly income",
  );
  if (income.error) errors.combinedGrossMonthlyIncome = income.error;

  const price = parseNonNegative(
    form.estimatedPurchasePrice,
    "Estimated purchase price",
  );
  if (price.error) errors.estimatedPurchasePrice = price.error;

  const cpf = parseNonNegative(
    form.combinedCpfOaBalance,
    "Combined CPF OA balance",
  );
  if (cpf.error) errors.combinedCpfOaBalance = cpf.error;

  const cash = parseNonNegative(
    form.availableCashSavings,
    "Available cash savings",
  );
  if (cash.error) errors.availableCashSavings = cash.error;

  const tenure = parseNonNegative(form.loanTenureYears, "Loan tenure");
  if (tenure.error) {
    errors.loanTenureYears = tenure.error;
  } else if (
    !Number.isInteger(tenure.value) ||
    tenure.value < MIN_LOAN_TENURE_YEARS ||
    tenure.value > MAX_LOAN_TENURE_YEARS
  ) {
    errors.loanTenureYears = `Loan tenure must be an integer from ${MIN_LOAN_TENURE_YEARS} to ${MAX_LOAN_TENURE_YEARS} years.`;
  }

  const bankRate = parseNonNegative(
    form.bankInterestRatePercent,
    "Bank interest rate",
  );
  if (form.financing === "BANK") {
    if (bankRate.error) {
      errors.bankInterestRatePercent = bankRate.error;
    } else if (bankRate.value === 0) {
      errors.bankInterestRatePercent =
        "Bank interest rate must be greater than 0.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, inputs: null };
  }

  return {
    errors,
    inputs: {
      citizenship: form.citizenship,
      combinedGrossMonthlyIncome: income.value,
      flatType: form.flatType,
      estimatedPurchasePrice: price.value,
      financing: form.financing,
      combinedCpfOaBalance: cpf.value,
      availableCashSavings: cash.value,
      loanTenureYears: tenure.value,
      bankInterestRatePercent: bankRate.value,
    },
  };
}
