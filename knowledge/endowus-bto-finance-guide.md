# Grants, loans and downpayment: BTO finance knowledge base

**Source:** [Endowus — Every young couple's financial guide to BTO](https://endowus.com/insights/planning-finances-hdb-bto)  
**Article updated:** 14 Jan 2026 · **Fee/grant tables cited as of:** 5 Sep 2024 (CPF Board / HDB)  
**Also cross-checked:** HDB credit-to-finance rules (loan tenure), IRAS Buyer’s Stamp Duty bands

This file is the calculator’s canonical reference. Prefer these numbers over ad-hoc guesses when changing formulas.

---

## 1. Enhanced CPF Housing Grant (EHG) — first-timer households

- Combined average monthly household income must not exceed **$9,000**.
- At least one buyer/spouse: continuous employment for 12 months prior and still working at flat application.

| Average monthly household income | EHG amount |
| --- | ---: |
| Not more than $1,500 | $120,000 |
| $1,501 – $2,000 | $110,000 |
| $2,001 – $2,500 | $105,000 |
| $2,501 – $3,000 | $95,000 |
| $3,001 – $3,500 | $90,000 |
| $3,501 – $4,000 | $80,000 |
| $4,001 – $4,500 | $70,000 |
| $4,501 – $5,000 | $65,000 |
| $5,001 – $5,500 | $55,000 |
| $5,501 – $6,000 | $50,000 |
| $6,001 – $6,500 | $40,000 |
| $6,501 – $7,000 | $30,000 |
| $7,001 – $7,500 | $25,000 |
| $7,501 – $8,000 | $20,000 |
| $8,001 – $8,500 | $10,000 |
| $8,501 – $9,000 | $5,000 |
| Above $9,000 | $0 |

Grant can be used toward the flat / downpayment (credited to CPF OA).

---

## 2. Age-gated schemes (need applicant ages)

### Deferred Income Assessment
Eligible if either applicant is a full-time student/NSF and/or completed studies/NS within 12 months before HFE application, **and**:
- At least one applicant aged **30 or below**
- At least one is a first-timer

Income is assessed closer to key collection (~3 months before); may raise loan but usually lowers EHG.

### Staggered Downpayment Scheme
Downpayment split into two instalments (Agreement for Lease + key collection). Requirements include:
- Both first-timers, or one first-timer + one second-timer
- Valid HFE on or before the **younger** applicant’s **30th** birthday
- Uncompleted **5-room or smaller** flat

---

## 3. Option fee at flat booking (cash / NETS)

| Flat type | Option fee |
| --- | ---: |
| 2-room Flexi | $500 |
| 3-room | $1,000 |
| 4-room, 5-room, Executive (4-room and bigger) | $2,000 |

Also: BTO application fee **$10**.

---

## 4. Downpayment schedule (75% LTV)

| Pathway | Agreement for Lease | Key collection |
| --- | --- | --- |
| HDB housing loan | **5%** of purchase price | **20%** of purchase price |
| Bank loan (LTV 75%) | **5% cash only** + another **5%** cash and/or CPF OA | **15%** of purchase price |

SC + PR pair: **+$10,000** premium on flat price (Citizen Top-up reclaimable later under conditions).

---

## 5. Ancillary fees

### HDB conveyancing legal fees (excl. GST)
- First $30,000: **$0.90** per $1,000
- Next $30,000: **$0.72** per $1,000
- Remainder: **$0.60** per $1,000

### Survey fees
| Flat type | Survey fee |
| --- | ---: |
| 2-room Flexi | $163.50 |
| 3-room | $231.60 |
| 4-room | $299.75 |
| 5-room | $354.25 |
| Executive | $408.75 *(extrapolated; article table ends at 5-room)* |

### Deed of Assignment stamp duty
**0.40%** of loan amount, capped at **$500**.

### Buyer’s Stamp Duty (IRAS residential, from 15 Feb 2023)
Progressive bands on purchase price (calculator implements full IRAS residential BSD schedule).

---

## 6. Loans, LTV, MSR, tenure (age-dependent)

- LTV for new BTO (Oct 2024 onwards): **75%** (HDB and bank).
- HDB interest: **2.6% p.a.** (0.1% above CPF OA rate; longstanding peg).
- **MSR:** monthly mortgage ≤ **30%** of gross monthly income.
- **TDSR:** all monthly debt ≤ **55%** of gross monthly income (not fully modelled in v1).

### Maximum repayment period — HDB loan
Shortest of:
1. **25 years**
2. **65 − average age of applicants**
3. Remaining lease of the flat − 20 years *(lease term not modelled; assume new BTO)*

### Maximum repayment period — bank loan on HDB flat
Up to **30 years**. Lower LTV may apply if tenure exceeds 25 years or extends past age 65 (MAS). Calculator uses:

`maxTenure = min(cap, floor(65 − averageApplicantAge))`

where `cap` is 25 (HDB) or 30 (bank).

---

## 7. Singapore baseline defaults used by the UI

| Input | Default | Rationale |
| --- | ---: | --- |
| Applicant ages | **25 / 25** | Product default (young first-timer couple) |
| Combined gross monthly income | $10,500 | Dual employment ~age mid-20s/early-30s (MOM age-band medians) |
| Flat type / price | 4-room / $450,000 | Common first-timer mid-range BTO |
| Combined CPF OA | $100,000 | Dual OA estimate for mid-20s dual earners |
| Cash savings | $30,000 | Typical cash buffer for fees + renovation runway |
| Loan tenure | max allowed for ages + financing | HDB @ age 25 avg → `min(25, 65−25) = 25` |

---

## 8. Calculator formulas (implementation contract)

```
ehgGrant              = lookupEhg(combinedGrossMonthlyIncome)
scPrPremium           = citizenship == SC_PR ? 10000 : 0
effectivePrice        = estimatedPurchasePrice + scPrPremium
netPurchasePrice      = effectivePrice - ehgGrant
loanAmount            = effectivePrice * 0.75
avgAge                = (applicant1Age + applicant2Age) / 2
maxTenureYears        = min(financingCap, floor(65 - avgAge))
monthlyInstallment    = PMT(loanAmount, interestRate, loanTenureYears)
msr                   = monthlyInstallment / combinedGrossMonthlyIncome
optionFee             = byFlatType (500 | 1000 | 2000)
```

HDB downpayment: Agreement 5% (CPF then cash); Key 20% (grant then CPF then cash).  
Bank downpayment: Agreement 5% mandatory cash + 5% CPF/cash; Key 15% (grant then CPF then cash).
