# The Family Ledger — Methodology

How every number on the site is computed, worked out by hand and verified
with Node against the shipped code (`app/data.js`, `app/calc.js`,
`app/store.js`). All figures are for the example household, the Alvarez
family, November 2026. Nothing is fetched from the network; every figure
comes from the seed data in `app/data.js` or from the user's own edits.

## The seed month: November 2026

- Income: $4,200 salary (Nov 1) + $650 freelance (Nov 15) = **$4,850**.
- Spending: 59 expense transactions totalling **$3,294**.
- Saved: $4,850 − $3,294 = **$1,556**.
- Savings rate: $1,556 / $4,850 = 0.3208… = **32%** (shown rounded).
- Transactions: 61 rows in total (2 income + 59 expenses).
- Bills: 8 recurring bills totalling **$1,842** a month.
- Budgets: 10 categories totalling **$3,550** a month.
- Budget health: $3,294 / $3,550 = 92.8%, shown as a 93% ring.

## Per-category spending vs budget (November 2026)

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

Check: 1350 + 544 + 226 + 266 + 303 + 89 + 117 + 110 + 162 + 127 = $3,294. ✓
Two categories are over budget: Dining Out by $6 and Utilities by $93.
Utilities is over mainly because the $110 family mobile plan and the $65
internet bill both land in November alongside the $86 electric bill and the
$42 water bill ($86 + $65 + $42 + $110 = $303).

## The 50/30/20 split (Planner page)

Needs = housing + groceries + transport + utilities + health
= 1350 + 544 + 266 + 303 + 117 = **$2,580** (53.2% of income; target 50%).

Wants = dining + entertainment + clothing + kids + household
= 226 + 89 + 110 + 162 + 127 = **$714** (14.7% of income; target 30%).

Savings = $4,850 − $3,294 = **$1,556** (32.1% of income; target 20%).

2,580 + 714 = 3,294 ✓. The verdict for November is "saving enough, but
needs are over 50%": the household saves well above the 20% target, but
needs eat more than half the income, mostly the $1,350 rent. The Planner
lets the user move the income and the three sliders and re-computes the
split and the verdict live.

## Savings goals (Goals page)

Projections count forward from November 2026 at each goal's monthly
contribution. Months left = ceil(remaining / monthly); the projected finish
is that many months after November 2026. A goal is on track when its
projected finish is no later than its target date.

- **g01 Emergency fund** — target $6,000, saved $4,250, $400/mo.
  Remaining $1,750 / $400 = 4.375 → **5 months → April 2027**, on track
  (target June 2027). Monthly needed to hit the target date: $219/mo.
- **g02 Family vacation** — target $2,400, saved $1,150, $250/mo.
  Remaining $1,250 / $250 = **5 months → April 2027**, on track
  (target June 2027). Monthly needed: $157/mo.
- **g03 Car down payment** — target $5,000, saved $1,800, $300/mo.
  Remaining $3,200 / $300 = 10.67 → **11 months → October 2027**, on
  track (target October 2027 — exactly on the line). Monthly needed: $267/mo.
- **g04 Kids college fund** — target $10,000, saved $2,300, $200/mo.
  Remaining $7,700 / $200 = 38.5 → **39 months → February 2030**,
  **behind** (target June 2028). To hit June 2028 there are 20 months
  left from November 2026, so it needs $7,700 / 20 = **$385/mo**.

The Goals page also has a Savings Goal Simulator: a slider per goal
($0–$1,000/mo, step $25, default = the goal's monthly contribution) that
re-computes months-to-goal and the projected finish date live. At $200/mo
the college fund is honestly behind; sliding it to $385/mo brings the
finish back to June 2028.

## Six-month history (Reports page)

| Month | Income | Spending | Saved |
|---|---|---|---|
| Jun 2026 | $4,850 | $3,410 | $1,440 |
| Jul 2026 | $4,850 | $3,285 | $1,565 |
| Aug 2026 | $4,850 | $3,520 | $1,330 |
| Sep 2026 | $4,850 | $3,190 | $1,660 |
| Oct 2026 | $4,850 | $3,340 | $1,510 |
| Nov 2026 | $4,850 | $3,294 | $1,556 |

Best month: **September 2026** (saved $1,660). Worst month: **August 2026**
(saved $1,330). November vs October: spending $3,340 → $3,294, down $46
(−1.4%).

## Bills (Bills page)

8 bills, $1,842/mo in total:

| Bill | Amount | Due day | Category | Autopay |
|---|---|---|---|---|
| Rent | $1,350 | 1st | Housing | yes |
| Gym | $45 | 5th | Health | no |
| Electric | $86 | 7th | Utilities | no |
| Streaming | $16 | 9th | Entertainment | yes |
| Internet | $65 | 12th | Utilities | yes |
| Water | $42 | 15th | Utilities | no |
| Mobile plan | $110 | 18th | Utilities | yes |
| Car insurance | $128 | 21st | Transport | no |

Check: 1350 + 45 + 86 + 16 + 65 + 42 + 110 + 128 = $1,842. ✓
Each bill has a paid/unpaid toggle that persists in localStorage. The
"upcoming bills" strip looks 7 days ahead from 26 November: Rent's
November due day has passed, so it rolls to 1 December, 5 days away.

### Bill calendar (new in round 3)

The Bills page also shows a November 2026 month grid, weeks starting
Sunday. November 1, 2026 is a Sunday and November 30 is a Monday, so the
month fits in **5 weeks**: Nov 1–7, 8–14, 15–21, 22–28, and Nov 29–30
plus 5 blank cells. Bills land on their due days: Rent on the 1st, Gym
on the 5th, Electric on the 7th, Streaming on the 9th, Internet on the
12th, Water on the 15th, Mobile plan on the 18th, Car insurance on the
21st. Paid bills render struck-through with a "Paid" badge; unpaid due
bills show their amount. The grid is built with pure date arithmetic
from year/month/day integers (`monthCalendar(2026, 11)` returns 5 weeks;
first cell 2026-11-01, last day cell 2026-11-30), so no timezone can
shift a date. Toggling a bill's paid state re-renders the calendar.

## Subscriptions (new in round 3)

The Subscriptions page audits the five recurring charges that are
**already in the November ledger** — no invented subscriptions, no new
spending. Each one appears in the bills or the transactions above:

| Subscription | $/mo | $/yr | Where it already appears |
|---|---|---|---|
| StreamFlix | $16 | $192 | Transaction e035, bill b04 |
| FitLife Gym | $45 | $540 | Transaction e040, bill b02 |
| FastNet Internet | $65 | $780 | Transaction e032, bill b05 |
| MobileOne | $110 | $1,320 | Transaction e034, bill b07 |
| SafeDrive Insurance | $128 | $1,536 | Transaction e029, bill b08 |

Verified totals: monthly $16 + $45 + $65 + $110 + $128 = **$364**;
annual $364 × 12 = **$4,368**. Subscriptions are $364 / $3,294 =
**11.1% of November spending**. The largest is SafeDrive Insurance at
$128/mo = **$1,536/yr**.

Each row has a Cancel / Keep toggle. Cancelling is a **what-if only**:
it does not change November's actuals ($3,294 spending, $1,556 saved).
It updates the "potential yearly saving" card — for example, cancelling
SafeDrive alone shows $1,536/yr of potential saving and drops the active
total to $236/mo ($2,832/yr). The choice persists in localStorage
(`cancelledSubs`) and is included in ledger exports.

## What-If Simulator (new in round 3, Planner page)

Pick a category and a monthly cut; the simulator shows the new spending,
new saving, new savings rate, the annual saving, and the re-computed
50/30/20 verdict. The cut is clamped to [0, that category's November
spend] — you cannot cut more than the category spends (e.g. the slider
caps at $89 for Entertainment).

Worked example — cut **Dining Out by $50/mo**:

- New spending: $3,294 − $50 = **$3,244**.
- New saving: $1,556 + $50 = **$1,606**.
- New savings rate: $1,606 / $4,850 = 0.3311… = **33.1%**.
- Annual saving from the cut: $50 × 12 = **$600/yr**.
- Dining is a "wants" category, so wants fall $714 → **$664**; needs stay
  $2,580. New split: needs 53.2%, wants 13.7%, savings 33.1% — the
  verdict stays "saving enough, but needs are over 50%".

## Debt Payoff Planner (Debt Planner page)

The three debts on the page are **illustrative planner inputs** — example
numbers to try the planner with. They are NOT part of the November ledger
totals (income $4,850, spending $3,294, saved $1,556 are unchanged by
them), and no debt payment appears in the November transactions.

| Debt | Balance | APR | Minimum/mo |
|---|---|---|---|
| Credit card | $1,850 | 22.9% | $55 |
| Auto loan | $8,400 | 6.9% | $210 |
| Store card | $640 | 26.9% | $35 |

Simulation (verified with Node): each month, interest accrues at
balance × APR / 100 / 12 on every open debt; each debt's minimum is paid
(or its remaining balance if smaller); then the extra payment plus the
freed minimums of paid-off debts go to the target debt — smallest
balance first for snowball, highest APR first for avalanche.

Worked example — **$100 extra per month**: snowball and avalanche are a
**tie** with these seed debts. Both pay the debts in the same order —
Store card ($640), then Credit card ($1,850), then Auto loan ($8,400) —
because after the store card is gone, the smallest remaining balance is
the credit card, so snowball targets it next too, exactly as avalanche
does (highest APR). Both finish in **31 months** with **$1,321.48**
total interest and **$12,211.48** total paid. The page says so honestly
instead of inventing a difference: with different debts the two
strategies can diverge, and the planner recomputes live when the user
adds, edits, or deletes a debt or changes the extra payment. If minimums
do not cover a debt's monthly interest, the planner warns that it never
pays off.

## Export / import (Reports page)

"Export ledger (JSON)" downloads the full state as
`family-ledger-2026-11.json`: `{version: 3, exportedAt, transactions,
budgets, paidBills, goalExtra, debts, month, cancelledSubs}`. "Import
ledger JSON" reads a file back, validates its shape (transactions array
with date/type/category/amount, budgets object, debts array with
name/balance/apr/minimum ≥ 0), replaces the state, and re-renders; a bad
file shows an error line and never crashes. Version-2 exports (no
`cancelledSubs`) still import cleanly — the missing field is normalised
to `{}`. Round-tripping an export (export → import) leaves every total
unchanged.

## What the site does not do

- No network requests: no external fonts, images, or CDNs; the font stack
  is system fonts only. There is no `http://` or `https://` string
  anywhere under `app/`.
- No accounts, no tracking, no server. State lives in the browser's
  localStorage under `family-ledger-v1`; "Reset" restores the seed data.
- All money is rounded to cents internally; displayed whole-dollar
  figures use standard rounding ($1,235 for $1,234.50 and up).
- Dates are parsed from `YYYY-MM-DD` strings, never through `Date`
  parsing of local times, so a transaction dated Nov 3 stays Nov 3 in
  every timezone.

## File map

- `app/index.html` — shell, nav (9 links), mount point, footer.
- `app/style.css` — design tokens, layout, responsive breakpoints,
  calendar grid styles.
- `app/data.js` — seed data only: categories, 61 transactions, 8 bills,
  4 goals, 6 months, 3 example debts, 5 subscriptions.
- `app/store.js` — state, localStorage, add/edit/delete, bill toggles,
  subscription toggles, goal contributions, debts, export/import.
- `app/calc.js` — pure money math: totals, per-category spend, budget
  status, bills-due, goal projection, 50/30/20 split, debt payoff,
  subscription totals, what-if, month calendar.
- `app/charts.js` — SVG bar, donut, ring, and mini-bar chart builders.
- `app/views.js` — router + one render function per page + control wiring.
- `app/format.js` — money and date formatting helpers.
- `app/main.js` — bootstrap only.
- `main.ts` — entrypoint: copies `app/` + `screenshots/` to the output
  directory and writes `dossier.json`.
- `serve.ts` — tiny local static server for testing (`node serve.ts`).
