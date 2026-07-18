"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  calculateBtoFinances,
  calculateMaxLoanTenureYears,
  clampLoanTenureYears,
  lookupEhgGrant,
  MIN_APPLICANT_AGE,
  MAX_APPLICANT_AGE,
  MIN_LOAN_TENURE_YEARS,
  YOUNG_COUPLE_AGE_CUTOFF,
  youngerApplicantAge,
  type CalculatorResult,
  type Citizenship,
  type FinancingOption,
  type FlatType,
} from "@/lib/calculations";
import {
  BTO_INCOME_CEILING,
  EHG_INCOME_CEILING,
  FLAT_TYPE_OPTIONS,
  getFlatDisableReason,
  getFlatTypeOption,
  INCOME_SLIDER_MAX,
  isFlatTypeEligible,
  resolveEligibleFlatType,
  TWO_ROOM_INCOME_CEILING,
} from "@/lib/flatOptions";
import {
  createDefaultFormState,
  validateFormState,
  type FormState,
} from "@/lib/form";
import { formatPercent, formatSgd } from "@/lib/format";
import styles from "./page.module.css";

const DEFAULT_TENURE_FALLBACK = 25;

const APPLICANT_AGE_OPTIONS = Array.from(
  { length: MAX_APPLICANT_AGE - MIN_APPLICANT_AGE + 1 },
  (_, index) => MIN_APPLICANT_AGE + index,
);

const CITIZENSHIP_OPTIONS: readonly {
  value: Citizenship;
  label: string;
  detail: string;
}[] = [
  {
    value: "SC_SC",
    label: "Both Singapore Citizens",
    detail: "Standard first-timer path",
  },
  {
    value: "SC_PR",
    label: "Singapore Citizen + PR",
    detail: "+$10,000 premium",
  },
];

const FINANCING_OPTIONS: readonly {
  value: FinancingOption;
  label: string;
  detail: string;
}[] = [
  {
    value: "HDB",
    label: "HDB loan",
    detail: "2.6% p.a. · 75% LTV · max 25 yrs",
  },
  {
    value: "BANK",
    label: "Bank loan",
    detail: "Market rate · 75% LTV · max 30 yrs",
  },
];

const INCOME_MILESTONES: readonly {
  value: number;
  label: string;
}[] = [
  { value: TWO_ROOM_INCOME_CEILING, label: "$7k" },
  { value: EHG_INCOME_CEILING, label: "$9k · No EHG" },
  { value: BTO_INCOME_CEILING, label: "$14k" },
];

/**
 * Client-side BTO Financial Calculator page with option buttons and sliders.
 */
export default function HomePage() {
  const [form, setForm] = useState<FormState>(createDefaultFormState);
  const [incomeFlash, setIncomeFlash] = useState<string | null>(null);
  const previousIncomeRef = useRef(Number(form.combinedGrossMonthlyIncome) || 0);

  const { inputs } = useMemo(() => validateFormState(form), [form]);

  const incomePreview = Number(form.combinedGrossMonthlyIncome) || 0;
  const age1Preview = Number(form.applicant1Age) || MIN_APPLICANT_AGE;
  const age2Preview = Number(form.applicant2Age) || MIN_APPLICANT_AGE;
  const maxTenurePreview = calculateMaxLoanTenureYears(
    form.financing,
    age1Preview,
    age2Preview,
  );
  const youngerAge = youngerApplicantAge(age1Preview, age2Preview);
  const previewEhg = lookupEhgGrant(incomePreview);
  const exceedsBtoCeiling = incomePreview > BTO_INCOME_CEILING;
  const flatIneligible =
    !exceedsBtoCeiling && !isFlatTypeEligible(form.flatType, incomePreview);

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

  useEffect(() => {
    const previous = previousIncomeRef.current;
    const next = incomePreview;
    previousIncomeRef.current = next;

    if (previous === next) {
      return;
    }

    const messages: string[] = [];

    if (previous <= TWO_ROOM_INCOME_CEILING && next > TWO_ROOM_INCOME_CEILING) {
      messages.push("Income exceeds 2-room Flexi ceiling");
    }
    if (previous <= EHG_INCOME_CEILING && next > EHG_INCOME_CEILING) {
      messages.push("Income exceeds EHG grant limit; grant drops to $0");
    }
    if (previous <= BTO_INCOME_CEILING && next > BTO_INCOME_CEILING) {
      messages.push("Not eligible for BTO");
    }

    if (messages.length === 0) {
      setIncomeFlash(null);
      return;
    }

    setIncomeFlash(messages.join(" · "));
    const timer = window.setTimeout(() => setIncomeFlash(null), 3200);
    return () => window.clearTimeout(timer);
  }, [incomePreview]);

  useEffect(() => {
    const resolved = resolveEligibleFlatType(form.flatType, incomePreview);
    if (resolved === null || resolved === form.flatType) {
      return;
    }

    const option = getFlatTypeOption(resolved);
    setForm((previous) => ({
      ...previous,
      flatType: resolved,
      estimatedPurchasePrice: String(
        option?.typicalPrice ?? Number(previous.estimatedPurchasePrice),
      ),
    }));
  }, [incomePreview, form.flatType]);

  useEffect(() => {
    const requested = Number(form.loanTenureYears) || DEFAULT_TENURE_FALLBACK;
    const clamped = clampLoanTenureYears(
      requested,
      form.financing,
      age1Preview,
      age2Preview,
    );
    if (clamped === requested) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      loanTenureYears: String(clamped),
    }));
  }, [
    form.financing,
    form.loanTenureYears,
    age1Preview,
    age2Preview,
  ]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
  }

  function handleFlatTypeChange(nextType: FlatType) {
    if (!isFlatTypeEligible(nextType, incomePreview)) {
      return;
    }

    const option = getFlatTypeOption(nextType);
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
    setIncomeFlash(null);
  }

  const incomeHint = exceedsBtoCeiling
    ? "Above $14,000 — not eligible for a new BTO flat"
    : incomePreview > EHG_INCOME_CEILING
      ? "Above $9,000 — not eligible for EHG"
      : incomePreview <= 0
        ? "Set income to see Enhanced CPF Housing Grant"
        : `Estimated EHG: ${formatSgd(previewEhg)}`;

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Singapore · First-timer estimate</p>
        <h1 className={styles.brand}>BTO Calculator</h1>
        <p className={styles.tagline}>
          Estimate your Enhanced CPF Housing Grant, payment timeline, stamp
          duty, and MSR — drag sliders for a quick estimate, or type exact
          figures when you need precision.
        </p>
      </header>

      <div className={styles.layout}>
        <section
          className={`${styles.panel} ${styles.printHide}`}
          aria-labelledby="inputs-heading"
        >
          <div className={styles.panelHead}>
            <h2 id="inputs-heading">Your details</h2>
            <button
              type="button"
              className={styles.btnGhost}
              onClick={handleClear}
            >
              Reset
            </button>
          </div>

          <div className={styles.formGrid}>
            <fieldset className={styles.field}>
              <legend>Applicant citizenship</legend>
              <div
                className={styles.choiceRow}
                role="radiogroup"
                aria-label="Applicant citizenship"
              >
                {CITIZENSHIP_OPTIONS.map((option) => {
                  const selected = form.citizenship === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`${styles.choiceBtn} ${selected ? styles.choiceBtnSelected : ""}`}
                      onClick={() => updateField("citizenship", option.value)}
                    >
                      <span className={styles.choiceLabel}>{option.label}</span>
                      <span className={styles.choiceDetail}>{option.detail}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <SliderField
              id="income"
              label="Combined gross monthly income"
              min={0}
              max={INCOME_SLIDER_MAX}
              step={100}
              value={incomePreview}
              onChange={(next) =>
                updateField("combinedGrossMonthlyIncome", String(next))
              }
              editable
              prefix="$"
              milestones={INCOME_MILESTONES}
              flashMessage={incomeFlash}
              hint={incomeHint}
              hintTone={
                exceedsBtoCeiling || incomePreview > EHG_INCOME_CEILING
                  ? "warn"
                  : "default"
              }
            />

            <div className={styles.ageRow}>
              <AgeSelectField
                id="age1"
                label="Applicant 1 age"
                value={age1Preview}
                onChange={(next) => updateField("applicant1Age", String(next))}
              />
              <AgeSelectField
                id="age2"
                label="Applicant 2 age"
                value={age2Preview}
                onChange={(next) => updateField("applicant2Age", String(next))}
              />
              <p
                className={`${styles.fieldHint} ${styles.ageHint} ${youngerAge <= YOUNG_COUPLE_AGE_CUTOFF ? "" : styles.fieldHintWarn}`}
              >
                Max loan tenure uses 65 − average age. Younger applicant is{" "}
                {youngerAge}
                {youngerAge <= YOUNG_COUPLE_AGE_CUTOFF
                  ? ` — may qualify for Deferred Income / Staggered Downpayment (≤${YOUNG_COUPLE_AGE_CUTOFF}).`
                  : ` — above typical young-couple scheme cutoff (${YOUNG_COUPLE_AGE_CUTOFF}).`}
              </p>
            </div>

            <FlatTypeChooser
              selected={form.flatType}
              income={incomePreview}
              onChange={handleFlatTypeChange}
            />

            <SliderField
              id="price"
              label="Estimated purchase price"
              min={150000}
              max={1000000}
              step={5000}
              value={Number(form.estimatedPurchasePrice) || 150000}
              onChange={(next) =>
                updateField("estimatedPurchasePrice", String(next))
              }
              editable
              prefix="$"
              hint="Buyer's Stamp Duty scales with this price"
            />

            <fieldset className={styles.field}>
              <legend>Financing</legend>
              <div
                className={styles.choiceRow}
                role="radiogroup"
                aria-label="Preferred financing"
              >
                {FINANCING_OPTIONS.map((option) => {
                  const selected = form.financing === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`${styles.choiceBtn} ${selected ? styles.choiceBtnSelected : ""}`}
                      onClick={() => updateField("financing", option.value)}
                    >
                      <span className={styles.choiceLabel}>{option.label}</span>
                      <span className={styles.choiceDetail}>{option.detail}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <SliderField
              id="cpf"
              label="Current combined CPF OA balance"
              min={0}
              max={300000}
              step={1000}
              value={Number(form.combinedCpfOaBalance) || 0}
              onChange={(next) =>
                updateField("combinedCpfOaBalance", String(next))
              }
              editable
              prefix="$"
            />

            <SliderField
              id="cash"
              label="Available cash savings"
              min={0}
              max={150000}
              step={1000}
              value={Number(form.availableCashSavings) || 0}
              onChange={(next) =>
                updateField("availableCashSavings", String(next))
              }
              editable
              prefix="$"
            />

            <SliderField
              id="tenure"
              label="Loan tenure"
              min={MIN_LOAN_TENURE_YEARS}
              max={maxTenurePreview}
              step={1}
              value={Number(form.loanTenureYears) || DEFAULT_TENURE_FALLBACK}
              onChange={(next) => updateField("loanTenureYears", String(next))}
              editable
              suffix=" years"
              hint={
                form.financing === "HDB"
                  ? `HDB max = shortest of 25 yrs or 65 − avg age (${maxTenurePreview} yrs)`
                  : `Bank max = shortest of 30 yrs or 65 − avg age (${maxTenurePreview} yrs)`
              }
            />

            {form.financing === "BANK" ? (
              <SliderField
                id="bankRate"
                label="Bank interest rate"
                min={1.5}
                max={5.5}
                step={0.1}
                value={Number(form.bankInterestRatePercent) || 3.5}
                onChange={(next) =>
                  updateField(
                    "bankInterestRatePercent",
                    String(Math.round(next * 10) / 10),
                  )
                }
                editable
                suffix="% p.a."
                decimals={1}
              />
            ) : null}
          </div>
        </section>

        <div className={styles.results} id="results-panel">
          {!result ? (
            <section className={styles.panel}>
              <h2>Results</h2>
              <p className={styles.emptyState}>
                Adjust the options and sliders to see live estimates.
              </p>
            </section>
          ) : (
            <>
              <div className={`${styles.resultsToolbar} ${styles.printHide}`}>
                <button
                  type="button"
                  className={styles.downloadPdfBtn}
                  onClick={() => window.print()}
                >
                  Download PDF
                </button>
              </div>
              <div className={styles.printRoot} id="print-summary">
                <p className={styles.printTitle}>BTO Financial Estimate</p>
                <SummaryPanel
                  result={result}
                  exceedsBtoCeiling={exceedsBtoCeiling}
                  flatIneligible={flatIneligible}
                />
                <TimelinePanel result={result} />
                <FeesPanel result={result} />
              </div>
            </>
          )}
        </div>
      </div>

      {result ? (
        <MobileSummaryBar
          result={result}
          exceedsBtoCeiling={exceedsBtoCeiling}
        />
      ) : null}

      <footer className={styles.footer}>
        Estimates only — not an official HDB, CPF, or IRAS assessment. Rules
        follow the project knowledge base and the{" "}
        <a
          href="https://endowus.com/insights/planning-finances-hdb-bto"
          target="_blank"
          rel="noreferrer"
        >
          Endowus BTO finance guide
        </a>{" "}
        (tables as of Sep 2024), plus HDB age-based tenure caps and IRAS
        Buyer&apos;s Stamp Duty bands. Verify final amounts on your HFE letter.
      </footer>
    </main>
  );
}

interface FlatTypeChooserProps {
  selected: FlatType;
  income: number;
  onChange: (value: FlatType) => void;
}

/**
 * Flat-type chooser: equal option buttons with per-type option fee hints.
 */
function FlatTypeChooser({ selected, income, onChange }: FlatTypeChooserProps) {
  return (
    <fieldset className={styles.field}>
      <legend>Flat type</legend>
      <div
        className={styles.flatGrid}
        role="radiogroup"
        aria-label="Flat type"
      >
        {FLAT_TYPE_OPTIONS.map((option) => {
          const disabled = !isFlatTypeEligible(option.value, income);
          const isSelected = selected === option.value;
          const reason = getFlatDisableReason(option.value, income);
          return (
            <div key={option.value} className={styles.flatChoiceWrap}>
              <button
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-disabled={disabled}
                disabled={disabled}
                className={`${styles.choiceBtn} ${styles.flatChoice} ${isSelected ? styles.choiceBtnSelected : ""} ${disabled ? styles.choiceBtnDisabled : ""}`}
                onClick={() => onChange(option.value)}
              >
                <span className={styles.choiceLabel}>{option.label}</span>
                <span className={styles.choiceDetail}>{option.hint}</span>
              </button>
              {disabled && reason ? (
                <p className={styles.disabledReason}>{reason}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

interface AgeSelectFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
}

/**
 * Age dropdown that always opens downward below the trigger (21–65).
 *
 * @param id - Input id for the label association.
 * @param label - Visible field label.
 * @param value - Selected age in whole years.
 * @param onChange - Called with the next age when the selection changes.
 */
function AgeSelectField({ id, label, value, onChange }: AgeSelectFieldProps) {
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const clamped = Math.min(
    MAX_APPLICANT_AGE,
    Math.max(MIN_APPLICANT_AGE, value),
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) {
      return;
    }

    const selected = listRef.current.querySelector<HTMLElement>(
      `[data-age="${clamped}"]`,
    );
    selected?.scrollIntoView({ block: "nearest" });
  }, [open, clamped]);

  const selectAge = (age: number) => {
    onChange(age);
    setOpen(false);
  };

  return (
    <div className={styles.ageSelectField} ref={rootRef}>
      <label htmlFor={id}>{label}</label>
      <button
        type="button"
        id={id}
        className={`${styles.ageSelect} ${open ? styles.ageSelectOpen : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((current) => !current)}
      >
        {clamped} years
      </button>
      {open ? (
        <ul
          ref={listRef}
          id={listboxId}
          className={styles.ageDropdown}
          role="listbox"
          aria-label={label}
        >
          {APPLICANT_AGE_OPTIONS.map((age) => {
            const selected = age === clamped;
            return (
              <li key={age} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-age={age}
                  className={`${styles.ageOption} ${selected ? styles.ageOptionSelected : ""}`}
                  onClick={() => selectAge(age)}
                >
                  {age} years
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

interface SliderFieldProps {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  hintTone?: "default" | "warn";
  editable?: boolean;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  milestones?: readonly { value: number; label: string }[];
  flashMessage?: string | null;
}

/**
 * Accessible range input with optional editable value, milestones, and flash alerts.
 *
 * Draft text only pushes to the parent while the user is actively typing.
 * Slider drags and external resets always win over a stale draft.
 */
function SliderField({
  id,
  label,
  min,
  max,
  step,
  value,
  onChange,
  hint,
  hintTone = "default",
  editable = false,
  prefix,
  suffix,
  decimals = 0,
  milestones,
  flashMessage,
}: SliderFieldProps) {
  const clamped = Math.min(max, Math.max(min, value));
  const percent = max === min ? 0 : ((clamped - min) / (max - min)) * 100;
  const [draft, setDraft] = useState(formatEditable(clamped, decimals));
  const [editing, setEditing] = useState(false);
  const draftDirtyRef = useRef(false);
  const lastPushedRef = useRef(clamped);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  function pushValue(next: number) {
    lastPushedRef.current = next;
    onChangeRef.current(next);
  }

  // Mirror parent value into the text box. External updates (Reset, auto
  // flat-type price) always win over a dirty draft.
  useEffect(() => {
    if (clamped !== lastPushedRef.current) {
      draftDirtyRef.current = false;
      setEditing(false);
      lastPushedRef.current = clamped;
      setDraft(formatEditable(clamped, decimals));
      return;
    }

    if (editing && draftDirtyRef.current) {
      return;
    }

    setDraft(formatEditable(clamped, decimals));
  }, [clamped, decimals, editing]);

  // Live-sync typed values only — never re-push draft when the slider moves.
  useEffect(() => {
    if (!editing || !draftDirtyRef.current) {
      return;
    }

    const parsed = Number(draft.replace(/,/g, ""));
    if (Number.isNaN(parsed)) {
      return;
    }

    const timer = window.setTimeout(() => {
      const snapped = snapToStep(parsed, min, max, step);
      pushValue(snapped);
    }, 200);

    return () => window.clearTimeout(timer);
  }, [draft, editing, min, max, step]);

  const display =
    suffix === " years"
      ? `${clamped} years`
      : suffix === "% p.a."
        ? `${clamped.toFixed(decimals)}% p.a.`
        : formatSgd(clamped, decimals);

  function commitDraft() {
    const wasDirty = draftDirtyRef.current;
    setEditing(false);
    draftDirtyRef.current = false;

    // Slider / Reset already updated the parent — don't overwrite with a stale draft.
    if (!wasDirty) {
      return;
    }

    const parsed = Number(draft.replace(/,/g, ""));
    if (Number.isNaN(parsed)) {
      setDraft(formatEditable(clamped, decimals));
      return;
    }

    const snapped = snapToStep(parsed, min, max, step);
    pushValue(snapped);
    setDraft(formatEditable(snapped, decimals));
  }

  function handleSliderChange(next: number) {
    draftDirtyRef.current = false;
    setEditing(false);
    setDraft(formatEditable(next, decimals));
    pushValue(next);
  }

  return (
    <div className={styles.field}>
      <div className={styles.sliderHeader}>
        <label htmlFor={id}>{label}</label>
        {editable ? (
          <div className={styles.sliderEdit}>
            {prefix ? <span className={styles.sliderPrefix}>{prefix}</span> : null}
            <input
              id={`${id}-exact`}
              className={styles.sliderInput}
              type="text"
              inputMode={decimals > 0 ? "decimal" : "numeric"}
              value={draft}
              aria-label={`${label} exact value`}
              onFocus={() => {
                draftDirtyRef.current = false;
                setEditing(true);
              }}
              onChange={(event) => {
                draftDirtyRef.current = true;
                setEditing(true);
                setDraft(event.target.value);
              }}
              onBlur={commitDraft}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
            />
            {suffix && suffix !== " years" && suffix !== "% p.a." ? (
              <span className={styles.sliderSuffix}>{suffix}</span>
            ) : null}
            {suffix === " years" ? (
              <span className={styles.sliderSuffix}>years</span>
            ) : null}
            {suffix === "% p.a." ? (
              <span className={styles.sliderSuffix}>% p.a.</span>
            ) : null}
          </div>
        ) : (
          <output className={styles.sliderValue} htmlFor={id}>
            {display}
          </output>
        )}
      </div>
      <div className={styles.sliderShell}>
        <input
          id={id}
          className={styles.slider}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          onChange={(event) => handleSliderChange(Number(event.target.value))}
          aria-valuetext={display}
          style={{ "--slider-pct": `${percent}%` } as CSSProperties}
        />
        {milestones && milestones.length > 0 ? (
          <div className={styles.milestoneTrack} aria-hidden="true">
            {milestones.map((milestone) => {
              const left =
                max === min
                  ? 0
                  : ((milestone.value - min) / (max - min)) * 100;
              return (
                <span
                  key={milestone.value}
                  className={styles.milestone}
                  style={{ left: `${left}%` }}
                >
                  <span className={styles.milestoneTick} />
                  <span className={styles.milestoneLabel}>{milestone.label}</span>
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className={styles.sliderBounds}>
        <span>{formatBound(min, decimals)}</span>
        <span>{formatBound(max, decimals)}</span>
      </div>
      {flashMessage ? (
        <p className={`${styles.flashAlert} ${styles.flashAlertActive}`} role="status">
          {flashMessage}
        </p>
      ) : null}
      {hint ? (
        <p
          className={`${styles.fieldHint} ${hintTone === "warn" ? styles.fieldHintWarn : ""}`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function formatEditable(value: number, decimals: number): string {
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  return String(Math.round(value));
}

function snapToStep(
  value: number,
  min: number,
  max: number,
  step: number,
): number {
  const clamped = Math.min(max, Math.max(min, value));
  const steps = Math.round((clamped - min) / step);
  const snapped = min + steps * step;
  const precision = step < 1 ? 1 : 0;
  return Number(snapped.toFixed(precision));
}

function formatBound(value: number, decimals: number): string {
  if (decimals > 0) {
    return value.toFixed(decimals);
  }
  if (value >= 1000) {
    return formatSgd(value);
  }
  return String(value);
}

function SummaryPanel({
  result,
  exceedsBtoCeiling,
  flatIneligible,
}: {
  result: CalculatorResult;
  exceedsBtoCeiling: boolean;
  flatIneligible: boolean;
}) {
  const eligibilityBlocked = exceedsBtoCeiling || flatIneligible;

  const msrBadgeClass = eligibilityBlocked
    ? styles.badgeFail
    : result.msrStatus === "pass"
      ? styles.badgePass
      : result.msrStatus === "warning"
        ? styles.badgeWarn
        : styles.badgeNa;

  const msrBadgeLabel = eligibilityBlocked
    ? "Ineligible"
    : result.msrStatus === "pass"
      ? "Pass"
      : result.msrStatus === "warning"
        ? "Warning"
        : "N/A";

  return (
    <section className={styles.panel} aria-labelledby="summary-heading">
      <h2 id="summary-heading">Summary</h2>

      {exceedsBtoCeiling ? (
        <p className={`${styles.alert} ${styles.alertFail}`} role="alert">
          Household income exceeds the $14,000 BTO income ceiling. You are not
          eligible to buy a new BTO flat under current HDB rules.
        </p>
      ) : null}

      {flatIneligible ? (
        <p className={`${styles.alert} ${styles.alertFail}`} role="alert">
          Selected flat type is not eligible at this income level.
        </p>
      ) : null}

      <div className={styles.summaryGrid}>
        <div className={`${styles.metric} ${styles.metricHighlight}`}>
          <span className={styles.metricLabel}>Enhanced CPF Housing Grant</span>
          <span className={styles.metricValue}>{formatSgd(result.ehgGrant)}</span>
        </div>
        <div className={`${styles.metric} ${styles.metricHighlight}`}>
          <span className={styles.metricLabel}>Monthly installment</span>
          <span className={styles.metricValue}>
            {formatSgd(result.monthlyInstallment)}
          </span>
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
          <span className={styles.metricLabel}>Total cash needed</span>
          <span className={styles.metricValue}>
            {formatSgd(result.totalCashRequired)}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Total CPF used</span>
          <span className={styles.metricValue}>
            {formatSgd(result.totalCpfUsed)}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabelRow}>
            <span>MSR</span>
            <InfoTip
              label="MSR formula"
              text="MSR = (Monthly installment ÷ Gross monthly income) × 100. HDB typically requires MSR ≤ 30%."
            />
          </span>
          <span className={`${styles.badge} ${msrBadgeClass}`}>
            {msrBadgeLabel}
            {!eligibilityBlocked && result.msr !== null
              ? ` · ${formatPercent(result.msr)}`
              : ""}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Interest rate</span>
          <span className={styles.metricValue}>
            {result.interestRatePercent.toFixed(2)}% p.a.
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabelRow}>
            <span>Loan tenure</span>
            <InfoTip
              label="Tenure formula"
              text="Max tenure = shortest of financing cap (HDB 25 / bank 30) and floor(65 − average applicant age)."
            />
          </span>
          <span className={styles.metricValue}>
            {result.loanTenureYears} yrs
            <em className={styles.feeNote}>
              {" "}
              · avg age {result.averageApplicantAge.toFixed(1)} · max{" "}
              {result.maxLoanTenureYears}
            </em>
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Fees &amp; stamp duty</span>
          <span className={styles.metricValue}>
            {formatSgd(result.fees.total, 2)}
          </span>
        </div>
      </div>

      {result.scPrPremium > 0 ? (
        <p className={`${styles.alert} ${styles.alertInfo}`}>
          SC/PR premium of {formatSgd(result.scPrPremium)} is included in the
          effective purchase price ({formatSgd(result.effectivePurchasePrice)}).
        </p>
      ) : null}

      {!eligibilityBlocked && result.msrStatus === "warning" ? (
        <p className={styles.alert} role="alert">
          MSR exceeds 30%. Under current income this loan may be unaffordable
          under Mortgage Servicing Ratio rules.
        </p>
      ) : null}

      {!eligibilityBlocked && result.msrStatus === "na" ? (
        <p className={styles.alert} role="alert">
          Combined income is $0 — MSR cannot be assessed.
        </p>
      ) : null}

      {result.cashShortfall > 0 ? (
        <p className={styles.alert}>
          Cash shortfall of {formatSgd(result.cashShortfall)} — you need{" "}
          {formatSgd(result.totalCashRequired)} across all payment phases.
        </p>
      ) : null}
    </section>
  );
}

function MobileSummaryBar({
  result,
  exceedsBtoCeiling,
}: {
  result: CalculatorResult;
  exceedsBtoCeiling: boolean;
}) {
  return (
    <aside className={styles.mobileBar} aria-label="Live summary">
      <div className={styles.mobileBarMetric}>
        <span>EHG</span>
        <strong>{formatSgd(result.ehgGrant)}</strong>
      </div>
      <div className={styles.mobileBarMetric}>
        <span>Monthly</span>
        <strong>{formatSgd(result.monthlyInstallment)}</strong>
      </div>
      <div className={styles.mobileBarMetric}>
        <span>Status</span>
        <strong className={exceedsBtoCeiling ? styles.mobileBarFail : styles.mobileBarOk}>
          {exceedsBtoCeiling
            ? "Ineligible"
            : result.msrStatus === "pass"
              ? "MSR Pass"
              : result.msrStatus === "warning"
                ? "MSR Warn"
                : "MSR N/A"}
        </strong>
      </div>
      <a className={styles.mobileBarLink} href="#results-panel">
        Full summary
      </a>
    </aside>
  );
}

/**
 * Compact info control that reveals formula/help text on hover or focus.
 */
function InfoTip({ label, text }: { label: string; text: string }) {
  const tipId = useId();

  return (
    <span className={styles.infoTip}>
      <button
        type="button"
        className={styles.infoTipBtn}
        aria-describedby={tipId}
        aria-label={label}
      >
        i
      </button>
      <span id={tipId} className={styles.infoTipBubble} role="tooltip">
        {text}
      </span>
    </span>
  );
}

function TimelinePanel({ result }: { result: CalculatorResult }) {
  const agreementCash =
    result.agreement.split.fromCash +
    result.fees.buyerStampDuty +
    result.fees.legalFees;
  const keyCollectionCash =
    result.keyCollection.split.fromCash + result.fees.surveyFee;
  const cashAcrossPhases =
    result.booking.totalCash + agreementCash + keyCollectionCash;

  return (
    <section className={styles.panel} aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">Payment timeline</h2>
      <p className={styles.timelineIntro}>
        Cash and CPF due at each milestone — from booking to key collection.
      </p>
      <ol className={styles.phaseList}>
        <li className={styles.phase}>
          <div className={styles.phaseRail} aria-hidden="true">
            <div className={styles.phaseStep}>1</div>
            <div className={styles.phaseConnector} />
          </div>
          <div className={styles.phaseBody}>
            <h3 className={styles.phaseTitle}>Flat booking</h3>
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
              <div className={styles.phaseTotal}>
                <span>Cash due</span>
                <span>{formatSgd(result.booking.totalCash)}</span>
              </div>
            </div>
          </div>
        </li>

        <li className={styles.phase}>
          <div className={styles.phaseRail} aria-hidden="true">
            <div className={styles.phaseStep}>2</div>
            <div className={styles.phaseConnector} />
          </div>
          <div className={styles.phaseBody}>
            <h3 className={styles.phaseTitle}>{result.agreement.label}</h3>
            <p className={styles.phaseMeta}>
              ~3–9 months · {result.agreement.percentOfPrice}% downpayment (
              {formatSgd(result.agreement.amountDue)})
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
              <div>
                <span>Buyer&apos;s Stamp Duty</span>
                <span>{formatSgd(result.fees.buyerStampDuty)}</span>
              </div>
              <div>
                <span>Legal fees (excl. GST)</span>
                <span>{formatSgd(result.fees.legalFees)}</span>
              </div>
              <div className={styles.phaseTotal}>
                <span>Cash due this phase</span>
                <span>{formatSgd(agreementCash)}</span>
              </div>
            </div>
          </div>
        </li>

        <li className={styles.phase}>
          <div className={styles.phaseRail} aria-hidden="true">
            <div className={styles.phaseStep}>3</div>
          </div>
          <div className={styles.phaseBody}>
            <h3 className={styles.phaseTitle}>{result.keyCollection.label}</h3>
            <p className={styles.phaseMeta}>
              ~3–5 years · {result.keyCollection.percentOfPrice}% remaining (
              {formatSgd(result.keyCollection.amountDue)})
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
              <div>
                <span>Survey fee</span>
                <span>{formatSgd(result.fees.surveyFee, 2)}</span>
              </div>
              <div className={styles.phaseTotal}>
                <span>Cash due this phase</span>
                <span>{formatSgd(keyCollectionCash, 2)}</span>
              </div>
            </div>
          </div>
        </li>
      </ol>

      <div className={styles.timelineRollup}>
        <div>
          <span>Cash across all phases</span>
          <strong>{formatSgd(cashAcrossPhases, 2)}</strong>
        </div>
        <div>
          <span>CPF used (OA)</span>
          <strong>{formatSgd(result.totalCpfUsed)}</strong>
        </div>
        <div>
          <span>EHG applied at keys</span>
          <strong>{formatSgd(result.keyCollection.split.fromGrant)}</strong>
        </div>
      </div>
    </section>
  );
}

function FeesPanel({ result }: { result: CalculatorResult }) {
  return (
    <section className={styles.panel} aria-labelledby="fees-heading">
      <h2 id="fees-heading">Fees &amp; stamp duty</h2>
      <div className={styles.feeList}>
        <div>
          <span>
            Buyer&apos;s Stamp Duty
            <em className={styles.feeNote}>scales with purchase price</em>
          </span>
          <span>{formatSgd(result.fees.buyerStampDuty)}</span>
        </div>
        <div>
          <span>HDB legal fees (excl. GST)</span>
          <span>{formatSgd(result.fees.legalFees)}</span>
        </div>
        <div>
          <span>Survey fee</span>
          <span>{formatSgd(result.fees.surveyFee, 2)}</span>
        </div>
        <div>
          <span>
            Deed of Assignment stamp duty
            <em className={styles.feeNote}>0.4% of loan · max $500</em>
          </span>
          <span>{formatSgd(result.fees.loanStampDuty)}</span>
        </div>
        <div className={styles.feeTotal}>
          <span>Total fees</span>
          <span>{formatSgd(result.fees.total, 2)}</span>
        </div>
      </div>
    </section>
  );
}
