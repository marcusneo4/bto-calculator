"use client";

import { useMemo, useState } from "react";
import {
  calculateBtoFinances,
  type CalculatorResult,
  type Citizenship,
  type FinancingOption,
  type FlatType,
} from "@/lib/calculations";
import {
  createDefaultFormState,
  validateFormState,
  type FormState,
} from "@/lib/form";
import { formatPercent, formatSgd } from "@/lib/format";
import styles from "./page.module.css";

/**
 * Client-side BTO Financial Calculator page.
 */
export default function HomePage() {
  const [form, setForm] = useState<FormState>(createDefaultFormState);
  const [submitted, setSubmitted] = useState(false);

  const { errors, inputs } = useMemo(() => validateFormState(form), [form]);

  const result: CalculatorResult | null = useMemo(() => {
    if (!submitted || !inputs) {
      return null;
    }

    try {
      return calculateBtoFinances(inputs);
    } catch {
      return null;
    }
  }, [submitted, inputs]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleCalculate() {
    setSubmitted(true);
  }

  function handleClear() {
    setForm(createDefaultFormState());
    setSubmitted(false);
  }

  const showErrors = submitted;

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.brand}>BTO Calculator</h1>
        <p className={styles.tagline}>
          Estimate Enhanced CPF Housing Grant eligibility, multi-stage
          downpayments, ancillary fees, and Mortgage Servicing Ratio health for
          Singapore BTO purchases.
        </p>
      </header>

      <div className={styles.layout}>
        <section className={styles.panel} aria-labelledby="inputs-heading">
          <h2 id="inputs-heading">Your details</h2>
          <div className={styles.formGrid}>
            <div className={styles.field}>
              <label htmlFor="citizenship">Applicant citizenship</label>
              <select
                id="citizenship"
                value={form.citizenship}
                onChange={(event) =>
                  updateField("citizenship", event.target.value as Citizenship)
                }
              >
                <option value="SC_SC">2 Singapore Citizens (SC/SC)</option>
                <option value="SC_PR">
                  1 Citizen + 1 Permanent Resident (SC/PR)
                </option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="income">Combined gross monthly income (SGD)</label>
              <input
                id="income"
                inputMode="decimal"
                value={form.combinedGrossMonthlyIncome}
                onChange={(event) =>
                  updateField("combinedGrossMonthlyIncome", event.target.value)
                }
                aria-invalid={showErrors && !!errors.combinedGrossMonthlyIncome}
              />
              {showErrors && errors.combinedGrossMonthlyIncome ? (
                <span className={styles.fieldError}>
                  {errors.combinedGrossMonthlyIncome}
                </span>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="flatType">BTO flat type</label>
              <select
                id="flatType"
                value={form.flatType}
                onChange={(event) =>
                  updateField("flatType", event.target.value as FlatType)
                }
              >
                <option value="TWO_ROOM_FLEXI">2-room Flexi</option>
                <option value="THREE_ROOM">3-room</option>
                <option value="FOUR_ROOM_OR_LARGER">4-room or larger</option>
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="price">Estimated purchase price (SGD)</label>
              <input
                id="price"
                inputMode="decimal"
                value={form.estimatedPurchasePrice}
                onChange={(event) =>
                  updateField("estimatedPurchasePrice", event.target.value)
                }
                aria-invalid={showErrors && !!errors.estimatedPurchasePrice}
              />
              {showErrors && errors.estimatedPurchasePrice ? (
                <span className={styles.fieldError}>
                  {errors.estimatedPurchasePrice}
                </span>
              ) : null}
            </div>

            <fieldset className={styles.field}>
              <legend>Preferred financing option</legend>
              <div className={styles.radioRow}>
                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="financing"
                    checked={form.financing === "HDB"}
                    onChange={() => updateField("financing", "HDB")}
                  />
                  HDB Housing Loan
                </label>
                <label className={styles.radioOption}>
                  <input
                    type="radio"
                    name="financing"
                    checked={form.financing === "BANK"}
                    onChange={() =>
                      updateField("financing", "BANK" as FinancingOption)
                    }
                  />
                  Bank Loan (75% LTV)
                </label>
              </div>
            </fieldset>

            <div className={styles.field}>
              <label htmlFor="cpf">Current combined CPF OA balance (SGD)</label>
              <input
                id="cpf"
                inputMode="decimal"
                value={form.combinedCpfOaBalance}
                onChange={(event) =>
                  updateField("combinedCpfOaBalance", event.target.value)
                }
                aria-invalid={showErrors && !!errors.combinedCpfOaBalance}
              />
              {showErrors && errors.combinedCpfOaBalance ? (
                <span className={styles.fieldError}>
                  {errors.combinedCpfOaBalance}
                </span>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="cash">Available cash savings (SGD)</label>
              <input
                id="cash"
                inputMode="decimal"
                value={form.availableCashSavings}
                onChange={(event) =>
                  updateField("availableCashSavings", event.target.value)
                }
                aria-invalid={showErrors && !!errors.availableCashSavings}
              />
              {showErrors && errors.availableCashSavings ? (
                <span className={styles.fieldError}>
                  {errors.availableCashSavings}
                </span>
              ) : null}
            </div>

            <div className={styles.field}>
              <label htmlFor="tenure">Loan tenure (years)</label>
              <input
                id="tenure"
                type="number"
                min={5}
                max={30}
                step={1}
                value={form.loanTenureYears}
                onChange={(event) =>
                  updateField("loanTenureYears", event.target.value)
                }
                aria-invalid={showErrors && !!errors.loanTenureYears}
              />
              {showErrors && errors.loanTenureYears ? (
                <span className={styles.fieldError}>{errors.loanTenureYears}</span>
              ) : null}
            </div>

            {form.financing === "BANK" ? (
              <div className={styles.field}>
                <label htmlFor="bankRate">Bank interest rate (% p.a.)</label>
                <input
                  id="bankRate"
                  inputMode="decimal"
                  value={form.bankInterestRatePercent}
                  onChange={(event) =>
                    updateField("bankInterestRatePercent", event.target.value)
                  }
                  aria-invalid={showErrors && !!errors.bankInterestRatePercent}
                />
                {showErrors && errors.bankInterestRatePercent ? (
                  <span className={styles.fieldError}>
                    {errors.bankInterestRatePercent}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.btnPrimary}
              onClick={handleCalculate}
            >
              Calculate
            </button>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={handleClear}
            >
              Clear
            </button>
          </div>
        </section>

        <div className={styles.results}>
          {!result ? (
            <section className={styles.panel}>
              <h2>Results</h2>
              <p className={styles.emptyState}>
                Enter your figures and select Calculate to see grants,
                downpayment timeline, fees, and MSR.
              </p>
            </section>
          ) : (
            <>
              <SummaryPanel result={result} />
              <TimelinePanel result={result} />
              <FeesPanel result={result} />
            </>
          )}
        </div>
      </div>

      <footer className={styles.footer}>
        Estimates only — not an official HDB or CPF assessment. Figures follow
        publicly published rules summarised in the{" "}
        <a
          href="https://endowus.com/insights/planning-finances-hdb-bto"
          target="_blank"
          rel="noreferrer"
        >
          Endowus BTO finance guide
        </a>{" "}
        (as of Sep 2024). Verify final amounts on your HFE letter.
      </footer>
    </main>
  );
}

function SummaryPanel({ result }: { result: CalculatorResult }) {
  const badgeClass =
    result.msrStatus === "pass"
      ? styles.badgePass
      : result.msrStatus === "warning"
        ? styles.badgeWarn
        : styles.badgeNa;

  const badgeLabel =
    result.msrStatus === "pass"
      ? "Pass"
      : result.msrStatus === "warning"
        ? "Warning"
        : "N/A";

  return (
    <section className={styles.panel} aria-labelledby="summary-heading">
      <h2 id="summary-heading">Summary dashboard</h2>
      <div className={styles.summaryGrid}>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Total grants awarded</span>
          <span className={styles.metricValue}>{formatSgd(result.ehgGrant)}</span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Net purchase price</span>
          <span className={styles.metricValue}>
            {formatSgd(result.netPurchasePrice)}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Estimated loan (75% LTV)</span>
          <span className={styles.metricValue}>{formatSgd(result.loanAmount)}</span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Monthly installment</span>
          <span className={styles.metricValue}>
            {formatSgd(result.monthlyInstallment)}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Affordability (MSR ≤ 30%)</span>
          <span className={`${styles.badge} ${badgeClass}`}>
            {badgeLabel}
            {result.msr !== null ? ` · ${formatPercent(result.msr)}` : ""}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Interest rate</span>
          <span className={styles.metricValue}>
            {result.interestRatePercent.toFixed(2)}% p.a.
          </span>
        </div>
      </div>

      {result.scPrPremium > 0 ? (
        <p className={`${styles.alert} ${styles.alertInfo}`} style={{ marginTop: "0.85rem" }}>
          SC/PR premium of {formatSgd(result.scPrPremium)} is included in the
          effective purchase price ({formatSgd(result.effectivePurchasePrice)}).
        </p>
      ) : null}

      {result.msrStatus === "warning" ? (
        <p className={styles.alert} style={{ marginTop: "0.85rem" }} role="alert">
          MSR exceeds 30%. Under current income levels this loan may be
          unaffordable under Mortgage Servicing Ratio rules.
        </p>
      ) : null}

      {result.msrStatus === "na" ? (
        <p className={styles.alert} style={{ marginTop: "0.85rem" }} role="alert">
          Combined income is $0 — MSR cannot be assessed.
        </p>
      ) : null}

      {result.cashShortfall > 0 ? (
        <p className={styles.alert} style={{ marginTop: "0.85rem" }}>
          Projected cash required across phases ({formatSgd(result.totalCashRequired)})
          exceeds available cash savings by {formatSgd(result.cashShortfall)}.
        </p>
      ) : null}
    </section>
  );
}

function TimelinePanel({ result }: { result: CalculatorResult }) {
  return (
    <section className={styles.panel} aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Payment timeline</h2>
      <div className={styles.phaseList}>
        <article className={styles.phase}>
          <h3 className={styles.phaseTitle}>Phase 1 · Flat booking</h3>
          <p className={styles.phaseMeta}>Immediate · cash / NETS only</p>
          <div className={styles.phaseRows}>
            <div>
              <span>Option fee</span>
              <span>{formatSgd(result.booking.optionFee)}</span>
            </div>
            <div>
              <span>Application fee</span>
              <span>{formatSgd(result.booking.applicationFee)}</span>
            </div>
            <div>
              <span>Total cash</span>
              <span>{formatSgd(result.booking.totalCash)}</span>
            </div>
          </div>
        </article>

        <article className={styles.phase}>
          <h3 className={styles.phaseTitle}>Phase 2 · {result.agreement.label}</h3>
          <p className={styles.phaseMeta}>
            ~3–9 months post-booking · {result.agreement.percentOfPrice}% of
            effective price ({formatSgd(result.agreement.amountDue)})
          </p>
          <div className={styles.phaseRows}>
            {result.agreement.mandatoryCash !== undefined ? (
              <div>
                <span>Mandatory cash (5%)</span>
                <span>{formatSgd(result.agreement.mandatoryCash)}</span>
              </div>
            ) : null}
            <div>
              <span>From CPF OA</span>
              <span>{formatSgd(result.agreement.split.fromCpf)}</span>
            </div>
            <div>
              <span>From cash</span>
              <span>{formatSgd(result.agreement.split.fromCash)}</span>
            </div>
          </div>
        </article>

        <article className={styles.phase}>
          <h3 className={styles.phaseTitle}>
            Phase 3 · {result.keyCollection.label}
          </h3>
          <p className={styles.phaseMeta}>
            ~3–5 years · {result.keyCollection.percentOfPrice}% of effective
            price ({formatSgd(result.keyCollection.amountDue)})
          </p>
          <div className={styles.phaseRows}>
            <div>
              <span>From EHG grant</span>
              <span>{formatSgd(result.keyCollection.split.fromGrant)}</span>
            </div>
            <div>
              <span>From CPF OA</span>
              <span>{formatSgd(result.keyCollection.split.fromCpf)}</span>
            </div>
            <div>
              <span>From cash</span>
              <span>{formatSgd(result.keyCollection.split.fromCash)}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function FeesPanel({ result }: { result: CalculatorResult }) {
  return (
    <section className={styles.panel} aria-labelledby="fees-heading">
      <h2 id="fees-heading">Ancillary fees</h2>
      <div className={styles.feeList}>
        <div>
          <span>HDB legal fees (excl. GST)</span>
          <span>{formatSgd(result.fees.legalFees)}</span>
        </div>
        <div>
          <span>Survey fee</span>
          <span>{formatSgd(result.fees.surveyFee, 2)}</span>
        </div>
        <div>
          <span>Deed of Assignment stamp duty</span>
          <span>{formatSgd(result.fees.loanStampDuty)}</span>
        </div>
        <div>
          <span>Total ancillary fees</span>
          <span>{formatSgd(result.fees.total, 2)}</span>
        </div>
      </div>
    </section>
  );
}
