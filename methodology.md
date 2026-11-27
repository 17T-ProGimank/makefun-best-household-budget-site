# The Family Ledger — methodology

A household budget site for the Alvarez family, November 2026. Every figure
on the site is computed live from the seed ledger in `app/data.js` by the pure
functions in `app/calc.js`; nothing is hard-coded into the views. This file
shows the model and the worked examples so any figure can be re-checked with
`node` (see "Verification" at the end).

## The month

- Household: The Alvarez Family. Month shown: November 2026 (`2026-11`).
- Income: $4,850 — salary $4,200 (Nov 1, Northwind Logistics) + freelance
  $650 (Nov 15, weekend design work). 2 income transactions.
- Spending: $3,294 — 59 expense transactions across 10 categories.
- Saved: $4,850 − $3,294 = **$1,556**. Savings rate: $1,556 / $4,850 = **32%**
  (0.3208, shown rounded).
- Total budgets: $3,550. Budget health ring: $3,294 / $3,550 = **93%** spent.

## Per-category budgets vs spending (November 2026)

| Category | Spent | Budget | Used | Status |
|---|---|---|---|---|
| Housing | $1,350 | $1,400 | 96% | $50 left |
| Groceries | $544 | $650 | 84% | $106 left |
| Dining Out | $226 | $220 | 103% | $6 OVER |
| Transport | $266 | $280 | 95% | $14 left |
| Utilities | $303 | $210 | 144% | $93 OVER |
| Entertainment | $89 | $150 | 59% | $61 left |
| Health | $117 | $180 | 65% | $63 left |
| Clothing | $110 | $120 | 92% | $10 left |
| Kids | $162 | $200 | 81% | $38 left |
| Household | $127 | $140 | 91% | $13 left |

Category totals sum to $3,294. The two over-budget categories are flagged on
the Budgets page: Dining is $6 over, Utilities $93 over (the mobile plan
$110 and electric $86 are the big items there).

## Bills

8 recurring bills, $1,842/month in total: Rent $1,350 (1st), Gym $45 (5th),
Electric $86 (7th), Streaming $16 (9th), Internet $65 (12th), Water $42
(15th), Mobile plan $110 (18th), Car insurance $128 (21st).
$1,350 + 45 + 86 + 16 + 65 + 42 + 110 + 128 = $1,842.

A bill whose due day has already passed in the current month rolls to next
month when the "upcoming bills" list is computed (e.g. from 26 Nov, Rent due
the 1st shows as Dec 1, 5 days away). Paid/unpaid toggles persist in
localStorage under the key `b03|2026-11` (bill id + month).

## Goals and the simulator

Projection counts from November 2026: months left = remaining / monthly
contribution, rounded up to whole months; projected finish = Nov 2026 +
months left. A goal is on track when its projected finish is no later than
its target date.

| Goal | Target | Saved | Monthly | Remaining | Months | Finish | Status |
|---|---|---|---|---|---|---|---|
| Emergency fund | $6,000 | $4,250 | $400 | $1,750 | 5 | Apr 2027 | On track |
| Family vacation | $2,400 | $1,150 | $250 | $1,250 | 5 | Apr 2027 | On track |
| Car down payment | $5,000 | $1,800 | $300 | $3,200 | 11 | Oct 2027 | On track |
| Kids college fund | $10,000 | $2,300 | $200 | $7,700 | 39 | Feb 2030 | Behind |

Worked examples: Emergency fund $1,750 / $400 = 4.375 → 5 months → Nov 2026
+ 5 = Apr 2027. Family vacation $1,250 / $250 = 5 months → Apr 2027.
Car down payment $3,200 / $300 = 10.67 → 11 months → Oct 2027. College fund
$7,700 / $200 = 38.5 → 39 months → Feb 2030, behind its Jun 2028 target:
it would need $7,700 / 20 months = **$385/month** to finish on time, and the
site says so honestly.

The Savings Goal Simulator (Goals page) re-runs the same calculation with
the slider's monthly value ($0–$1,000, step $25): months-to-goal and
projected finish update live, plus the monthly amount needed to hit the
target date.

## Six-month history

| Month | Income | Spending | Saved |
|---|---|---|---|
| Jun 2026 | $4,850 | $3,410 | $1,440 |
| Jul 2026 | $4,850 | $3,285 | $1,565 |
| Aug 2026 | $4,850 | $3,520 | $1,330 |
| Sep 2026 | $4,850 | $3,190 | $1,660 |
| Oct 2026 | $4,850 | $3,340 | $1,510 |
| Nov 2026 | $4,850 | $3,294 | $1,556 |

Best month: Sep 2026 (saved $1,660). Worst month: Aug 2026 (saved $1,330).
Month-over-month Nov vs Oct: spending −$46 (−1.4%).

## 50/30/20 planner

Rule of thumb on $4,850 income: needs 50% = $2,425, wants 30% = $1,455,
savings 20% = $970. Actual November spend: needs (housing + groceries +
transport + utilities + health) = $1,350 + 544 + 266 + 303 + 117 = **$2,580**;
wants (dining + entertainment + clothing + kids + household) = $226 + 89 +
110 + 162 + 127 = **$714**; actual savings $1,556. Verdict: saving enough
but needs over target — the Planner page computes this live from the income
input and the sliders.

## Debt Payoff Planner — worked example

**The three seeded debts are illustrative planner inputs only.** They are
example debts to try the planner with; they do NOT change the November ledger
(income $4,850, spending $3,294, saved $1,556) and no debt payment is counted
in the month's spending.

Seed debts: Store card $640 at 26.9% APR, $35 minimum; Credit card $1,850 at
22.9% APR, $55 minimum; Auto loan $8,400 at 6.9% APR, $210 minimum. Total
owed $10,890; minimums $300/month.

Simulation (calc.js `debtPayoff`): each month, interest accrues on every open
debt at balance × APR / 100 / 12; each debt is paid its minimum (or its
remaining balance if smaller); then the extra payment plus the freed
minimums of paid-off debts go to the target debt — smallest balance for
snowball, highest APR for avalanche (ties broken by smallest balance).
Stops when all balances reach $0, or after 600 months (then "never pays
off"). Money is rounded to cents.

At **$100 extra per month** ($400/month total) the two strategies **tie
exactly** — this is honest, not a rounding artifact:

| Strategy | Payoff order | Months | Total interest | Total paid |
|---|---|---|---|---|
| Snowball | Store card → Credit card → Auto loan | 31 | $1,329.60 | $12,219.60 |
| Avalanche | Store card → Credit card → Auto loan | 31 | $1,329.60 | $12,219.60 |

Why they tie: both methods target the Store card first (smallest balance
*and* highest APR), and once it clears, the Credit card is the smaller of
the two remaining debts, so snowball targets it second too — the same order,
the same payments, the same totals. With no extra payment the tie holds as
well: 45 months, $2,307.94 interest for both. The planner shows the tie
rather than inventing a difference; with different debts the strategies can
diverge, and the page then shows the saving in dollars and months.

Warning case: if a debt's minimum payment does not cover its monthly
interest and there is no extra payment, that debt never pays off — the page
shows a warning line instead of a finish date.

## Export / import format

Reports page, "Export ledger (JSON)" downloads the full state as
`family-ledger-2026-11.json`:

```json
{
  "version": 2,
  "exportedAt": "2026-11-27T...",
  "transactions": [ { "id": "t001", "date": "2026-11-01", "type": "income", "category": "income", "merchant": "...", "note": "...", "amount": 4200 } ],
  "budgets": { "housing": 1400 },
  "paidBills": { "b03|2026-11": true },
  "goalExtra": { "g01": 150 },
  "debts": [ { "id": "d01", "name": "Store card", "balance": 640, "apr": 26.9, "minimum": 35 } ],
  "month": "2026-11"
}
```

Import validates the shape (transactions array with date/type/category/
amount, budgets object, debts array with name/balance/apr/minimum numbers
≥ 0), normalises any missing piece from the seed, and never throws: a bad
file shows its error on the page and leaves the ledger untouched.

## Persistence

State lives in localStorage under key `family-ledger-v1`. Every edit (add /
edit / delete a transaction, change a budget, toggle a bill, contribute to a
goal, add / edit / delete a debt) saves immediately and re-renders. Deleting
all debts is a valid empty state: the planner shows its empty state with the
add form, and a later reload keeps the debts list empty rather than
re-seeding the examples.

## Verification

From the entry root, with Node 22:

```sh
for f in app/*.js; do node --check "$f"; done
node -e "import('./app/calc.js').then(async c => {
  const d = await import('./app/data.js');
  console.log(c.monthTotals(d.TRANSACTIONS, '2026-11'));
  console.log(c.debtPayoff(d.DEBTS, 100));
})"
```

Expected: `{ income: 4850, spending: 3294, saved: 1556, rate: 0.32 }` and a
debt payoff tie at 31 months / $1,329.60 interest for both strategies.
