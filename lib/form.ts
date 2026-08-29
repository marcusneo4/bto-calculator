/**
 * Form state helpers and field validation for the calculator UI.
 */

import {
  DEFAULT_APPLICANT_AGE,
  DEFAULT_BANK_INTEREST_RATE_PERCENT,
  DEFAULT_LOAN_TENURE_YEARS,
  MAX_APPLICANT_AGE,
  MAX_BANK_INTEREST_RATE_PERCENT,
  MIN_APPLICANT_AGE,
  MIN_BANK_INTEREST_RATE_PERCENT,
  calculateMaxLoanTenureYears,
  clampLoanTenureYears,
  getMinLoanTenureYears,
  type CalculatorInputs,
  type Citizenship,
  type FinancingOption,
  type FlatType,
} from "./calculations";
import { applicantAgeLabel } from "./format";

export interface FormState {
  citizenship: Citizenship;
  combinedGrossMonthlyIncome: string;
  flatType: FlatType;
  estimatedPurchasePrice: string;
  financing: FinancingOption;
  combinedCpfOaBalance: string;
  availableCashSavings: string;
  applicant1Name: string;
  applicant2Name: string;
  applicant1Age: string;
  applicant2Age: string;
  loanTenureYears: string;
  bankInterestRatePercent: string;
}

export type FormErrors = Partial<
  Record<
    | "combinedGrossMonthlyIncome"
    | "estimatedPurchasePrice"
    | "combinedCpfOaBalance"
    | "availableCashSavings"
    | "applicant1Age"
    | "applicant2Age"
    | "loanTenureYears"
    | "bankInterestRatePercent",
    string
  >
>;

/** Singapore dual-earner mid-20s baseline (see knowledge/endowus-bto-finance-guide.md). */
export const DEFAULT_INCOME = 10_500;
export const DEFAULT_PRICE = 450_000;
export const DEFAULT_CPF_OA = 100_000;
export const DEFAULT_CASH = 30_000;

/**
 * Baseline form values for Clear/reset (Singapore-average sliders).
 */
export function createDefaultFormState(): FormState {
  const financing: FinancingOption = "HDB";
  const applicant1Age = DEFAULT_APPLICANT_AGE;
  const applicant2Age = DEFAULT_APPLICANT_AGE;
  const maxTenure = calculateMaxLoanTenureYears(
    financing,
    applicant1Age,
    applicant2Age,
  );
  const loanTenureYears = Math.min(DEFAULT_LOAN_TENURE_YEARS, maxTenure);

  return {
    citizenship: "SC_SC",
    combinedGrossMonthlyIncome: String(DEFAULT_INCOME),
    flatType: "FOUR_ROOM",
    estimatedPurchasePrice: String(DEFAULT_PRICE),
    financing,
    combinedCpfOaBalance: String(DEFAULT_CPF_OA),
    availableCashSavings: String(DEFAULT_CASH),
    applicant1Name: "",
    applicant2Name: "",
    applicant1Age: String(applicant1Age),
    applicant2Age: String(applicant2Age),
    loanTenureYears: String(loanTenureYears),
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

function parseAge(
  raw: string,
  label: string,
): { value: number; error?: string } {
  const parsed = parseNonNegative(raw, label);
  if (parsed.error) {
    return parsed;
  }

  if (
    !Number.isInteger(parsed.value) ||
    parsed.value < MIN_APPLICANT_AGE ||
    parsed.value > MAX_APPLICANT_AGE
  ) {
    return {
      value: parsed.value,
      error: `${label} must be an integer from ${MIN_APPLICANT_AGE} to ${MAX_APPLICANT_AGE}.`,
    };
  }

  return parsed;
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

  const age1Label = applicantAgeLabel(form.applicant1Name, 1);
  const age2Label = applicantAgeLabel(form.applicant2Name, 2);

  const age1 = parseAge(form.applicant1Age, age1Label);
  if (age1.error) errors.applicant1Age = age1.error;

  const age2 = parseAge(form.applicant2Age, age2Label);
  if (age2.error) errors.applicant2Age = age2.error;

  const maxTenure = calculateMaxLoanTenureYears(
    form.financing,
    age1.value || MIN_APPLICANT_AGE,
    age2.value || MIN_APPLICANT_AGE,
  );
  const minTenure = getMinLoanTenureYears(form.financing, maxTenure);

  const tenure = parseNonNegative(form.loanTenureYears, "Loan tenure");
  if (tenure.error) {
    errors.loanTenureYears = tenure.error;
  } else if (!Number.isInteger(tenure.value)) {
    errors.loanTenureYears = "Loan tenure must be a whole number of years.";
  } else if (tenure.value < minTenure) {
    errors.loanTenureYears = `Loan tenure must be at least ${minTenure} years.`;
  }

  const bankRate = parseNonNegative(
    form.bankInterestRatePercent,
    "Bank interest rate",
  );
  if (form.financing === "BANK") {
    if (bankRate.error) {
      errors.bankInterestRatePercent = bankRate.error;
    } else if (bankRate.value < MIN_BANK_INTEREST_RATE_PERCENT) {
      errors.bankInterestRatePercent = `Bank interest rate must be at least ${MIN_BANK_INTEREST_RATE_PERCENT}%.`;
    } else if (bankRate.value > MAX_BANK_INTEREST_RATE_PERCENT) {
      errors.bankInterestRatePercent = `Bank interest rate cannot exceed ${MAX_BANK_INTEREST_RATE_PERCENT}%.`;
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, inputs: null };
  }

  const loanTenureYears = clampLoanTenureYears(
    tenure.value,
    form.financing,
    age1.value,
    age2.value,
  );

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
      applicant1Age: age1.value,
      applicant2Age: age2.value,
      loanTenureYears,
      bankInterestRatePercent: bankRate.value,
    },
  };
}
