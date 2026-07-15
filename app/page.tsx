"use client";

import { useMemo, useState } from "react";
import {
  calculateBtoFinances,
  MAX_LOAN_TENURE_YEARS,
  MIN_LOAN_TENURE_YEARS,
  type CalculatorResult,
  type Citizenship,
  type FinancingOption,
  type FlatType,
} from "@/lib/calculations";
import { FLAT_TYPE_OPTIONS } from "@/lib/flatOptions";
import {
  createDefaultFormState,
  validateFormState,
  type FormState,
} from "@/lib/form";
import { formatPercent, formatSgd } from "@/lib/format";
import styles from "./page.module.css";

/**
 * Client-side BTO Financial Calculator page with slider-driven inputs.
 */
export default function HomePage() {
  const [form, setForm] = useState<FormState>(createDefaultFormState);

  const { inputs } = useMemo(() => validateFormState(form), [form]);

  const result: CalculatorResult | null = useMemo(() => {
    if (!inputs) {
      return null;
    }

    try {
      return calculateBtoFinances(inputs);
    } catch {
      return null;
    }
  }, [inputs]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleFlatTypeChange(nextType: FlatType) {
    const option = FLAT_TYPE_OPTIONS.find((item) => item.value === nextType);
    setForm((previous) => ({
      ...previous,
      flatType: nextType,
      estimatedPurchasePrice: String(
        option?.typicalPrice ?? Number(previous.estimatedPurchasePrice),
      ),
    }));
  }

  function handleClear() {
    setForm(createDefaultFormState());
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.brand}>BTO Calculator</h1>
        <p className={styles.tagline}>
          Drag the sliders to estimate Enhanced CPF Housing Grant, downpayment
          timeline, fees, and MSR — no typing required.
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

            <SliderField
              id="income"
              label="Combined gross monthly income"
              min={0}
              max={14000}
              step={100}
              value={Number(form.combinedGrossMonthlyIncome) || 0}
              display={formatSgd(Number(form.combinedGrossMonthlyIncome) || 0)}
              onChange={(next) =>
                updateField("combinedGrossMonthlyIncome", String(next))
              }
            />

            <fieldset className={styles.field}>
              <legend>BTO flat type &amp; size class</legend>
              <div className={styles.flatGrid} role="radiogroup" aria-label="Flat type">
                {FLAT_TYPE_OPTIONS.map((option) => {
                  const selected = form.flatType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`${styles.flatCard} ${selected ? styles.flatCardSelected : ""}`}
                      onClick={() => handleFlatTypeChange(option.value)}
                    >
                      <span className={styles.flatLabel}>{option.label}</span>
                      <span className={styles.flatSize}>{option.sizeLabel}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <SliderField
              id="price"
              label="Estimated purchase price"
              min={150000}
              max={900000}
              step={5000}
              value={Number(form.estimatedPurchasePrice) || 150000}
              display={formatSgd(Number(form.estimatedPurchasePrice) || 0)}
              onChange={(next) =>
                updateField("estimatedPurchasePrice", String(next))
              }
            />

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

            <SliderField
              id="cpf"
              label="Current combined CPF OA balance"
              min={0}
              max={300000}
              step={1000}
              value={Number(form.combinedCpfOaBalance) || 0}
              display={formatSgd(Number(form.combinedCpfOaBalance) || 0)}
              onChange={(next) =>
                updateField("combinedCpfOaBalance", String(next))
              }
            />

            <SliderField
              id="cash"
              label="Available cash savings"
              min={0}
              max={150000}
              step={1000}
              value={Number(form.availableCashSavings) || 0}
              display={formatSgd(Number(form.availableCashSavings) || 0)}
              onChange={(next) =>
                updateField("availableCashSavings", String(next))
              }
            />

            <SliderField
              id="tenure"
              label="Loan tenure"
              min={MIN_LOAN_TENURE_YEARS}
              max={MAX_LOAN_TENURE_YEARS}
              step={1}
              value={Number(form.loanTenureYears) || DEFAULT_TENURE_FALLBACK}
              display={`${Number(form.loanTenureYears) || DEFAULT_TENURE_FALLBACK} years`}
              onChange={(next) => updateField("loanTenureYears", String(next))}
            />

            {form.financing === "BANK" ? (
              <SliderField
                id="bankRate"
                label="Bank interest rate"
                min={1.5}
                max={5.5}
                step={0.1}
                value={Number(form.bankInterestRatePercent) || 3.5}
                display={`${Number(form.bankInterestRatePercent).toFixed(1)}% p.a.`}
                onChange={(next) =>
                  updateField(
                    "bankInterestRatePercent",
                    String(Math.round(next * 10) / 10),
                  )
                }
              />
            ) : null}
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={handleClear}
            >
              Reset to defaults
            </button>
          </div>
        </section>

        <div className={styles.results}>
          {!result ? (
            <section className={styles.panel}>
              <h2>Results</h2>
              <p className={styles.emptyState}>
                Adjust the sliders to see live estimates.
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
        Estimates only — not an official HDB or CPF assessment. Flat size bands
        are approximate planning figures. Rules follow the{" "}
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

const DEFAULT_TENURE_FALLBACK = 25;

interface SliderFieldProps {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (value: number) => void;
}

/**
 * Accessible range input with live formatted value display.
 */
function SliderField({
  id,
  label,
  min,
  max,
  step,
  value,
  display,
  onChange,
}: SliderFieldProps) {
  const clamped = Math.min(max, Math.max(min, value));

  return (
    <div className={styles.field}>
      <div className={styles.sliderHeader}>
        <label htmlFor={id}>{label}</label>
        <output className={styles.sliderValue} htmlFor={id}>
          {display}
        </output>
      </div>
      <input
        id={id}
        className={styles.slider}
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={display}
      />
      <div className={styles.sliderBounds}>
        <span>{step < 1 ? min.toFixed(1) : formatBound(min)}</span>
        <span>{step < 1 ? max.toFixed(1) : formatBound(max)}</span>
      </div>
    </div>
  );
}

function formatBound(value: number): string {
  if (value >= 1000) {
    return formatSgd(value);
  }
  return String(value);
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
        <p
          className={`${styles.alert} ${styles.alertInfo}`}
          style={{ marginTop: "0.85rem" }}
        >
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
          Projected cash required across phases (
          {formatSgd(result.totalCashRequired)}) exceeds available cash savings
          by {formatSgd(result.cashShortfall)}.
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
