# The Family Ledger — Methodology

## What the site is

The Family Ledger is a static household-budget site for one fictional
household — the Alvarez family — covering November 2026. It has seven
hash-routed pages, all linked from the top navigation on every page:

1. **Dashboard** (`#/`): month summary cards, a budget-health ring,
   the top 5 category bars, bills due in the next 7 days, the latest 8
   transactions, and a six-month savings mini-trend.
2. **Transactions** (`#/transactions`): the full ledger — add, edit and
   delete transactions through a validated form, filter by category and
   month, search by merchant or note, a running-balance column, and a
   totals row.
3. **Budgets** (`#/budgets`): one envelope per category with progress
   bars, spent/remaining, over-budget flags, a rollover note, and a
   working edit-budget control.
4. **Bills** (`#/bills`): eight recurring bills with due days, amounts,
   a paid/unpaid toggle that works and persists, a next-30-days strip,
   and a monthly bills total.
5. **Goals** (`#/goals`): four savings goals with progress bars, a
   working add-contribution control, target dates, and a projected
   finish date computed from the monthly contribution, with an
   on-track / behind status.
6. **Reports** (`#/reports`): a six-month income-vs-spending bar chart
   (inline SVG), a category donut (SVG), month-over-month change, and
   top-spending insight lines, with best/worst month callouts.
7. **Planner** (`#/planner`): a 50/30/20 rule calculator — income input
   and three sliders for the needs/wants/savings split, recomputed live
   against what the household actually spent, with a verdict line.

Nothing is hardcoded on the pages. Every figure on every page is
computed at render time from the ledger state (see "How the numbers are
computed" below), so adding, editing or deleting a transaction moves
every total, bar, chart and verdict. The only fixed inputs are the seed
data in `app/data.js`.

## The data model

All figures describe the fictional Alvarez household in November 2026
(`CURRENT_MONTH = '2026-11'` in `app/data.js`). Amounts are US dollars.

- **Income, November 2026: $4,850.** Two income transactions: salary
  $4,200 on Nov 1 ("Paycheck — Northwind Logistics") and freelance
  $650 on Nov 15 ("Freelance — weekend design").
- **Transactions: 61 in total** — 59 expenses + 2 income entries.
- **Spending, November 2026: $3,294** across those 59 expenses.
- **Saved: $1,556** (income minus spending). **Savings rate: 32%**
  ($1,556 / $4,850 = 0.3208, rounded to 32%).
- **Budgets: $3,550 total** across 10 envelopes.
- **Bills: $1,842 total** across 8 recurring bills.
- **Goals: 4**, with a planned monthly contribution each.

### Per-category budgets vs spending (November 2026)

| Category | Spent | Budget | Used | Status |
|---|---|---|---|---|
| Housing | $1,350 | $1,400 | 96% | $50 left |
| Groceries | $544 | $650 | 84% | $106 left |
| Dining Out | $226 | $220 | 103% | **$6 over** |
| Transport | $266 | $280 | 95% | $14 left |
| Utilities | $303 | $210 | 144% | **$93 over** |
| Entertainment | $89 | $150 | 59% | $61 left |
| Health | $117 | $180 | 65% | $63 left |
| Clothing | $110 | $120 | 92% | $10 left |
| Kids | $162 | $200 | 81% | $38 left |
| Household | $127 | $140 | 91% | $13 left |

Two envelopes are over budget. Dining Out is $6 over ($226 vs $220 —
ten charges: coffee runs, pizza night, tacos, a family lunch and an
ice-cream treat). Utilities is $93 over ($303 vs $210) — four bills
landed in November: electric $86, internet $65, water $42 and the family
mobile plan $110, totalling $303. The other eight envelopes are inside
budget; $3,294 spent of $3,550 budgeted is 93% of the plan used — that
93% is the number the dashboard's budget-health ring shows
(3294/3550 = 0.9279, rounded to 93%), with $256 left across the
envelopes (3550 − 3294).

### Six-month history (June–November 2026)

Income is $4,850 in every month of the history; spending varies. Saved
is income minus spending in each month:

| Month | Income | Spending | Saved |
|---|---|---|---|
| Jun 2026 | $4,850 | $3,410 | $1,440 |
| Jul 2026 | $4,850 | $3,285 | $1,565 |
| Aug 2026 | $4,850 | $3,520 | $1,330 |
| Sep 2026 | $4,850 | $3,190 | $1,660 |
| Oct 2026 | $4,850 | $3,340 | $1,510 |
| Nov 2026 | $4,850 | $3,294 | $1,556 |

November spending ($3,294) is the exact sum of the 59 expense
transactions in the ledger; the earlier months are the family's recorded
history. Best month: September 2026 ($1,660 saved). Weakest month:
August 2026 ($1,330 saved). Month over month, November spending was
down 1% on October ($3,294 vs $3,340 — a $46 drop, 46/3340 = 1.4%,
rounded to 1%); income was flat.

### Bills

| Bill | Amount | Due day | Autopay |
|---|---|---|---|
| Rent | $1,350 | 1 | Yes |
| Gym | $45 | 5 | No |
| Electric | $86 | 7 | No |
| Streaming | $16 | 9 | Yes |
| Internet | $65 | 12 | Yes |
| Water | $42 | 15 | No |
| Mobile plan | $110 | 18 | Yes |
| Car insurance | $128 | 21 | No |

Total: 1350 + 45 + 86 + 16 + 65 + 42 + 110 + 128 = **$1,842**.
Rent alone is 73% of the bills total. Note that four of the bills
(electric, internet, water, mobile) are also the four Utilities
transactions in the ledger, and rent is the single Housing transaction.

### Savings goals

| Goal | Saved | Target | Remaining | Monthly | Target date | Projected finish | Status |
|---|---|---|---|---|---|---|---|
| Emergency fund | $4,250 | $6,000 | $1,750 | $400/mo | Jun 2027 | Apr 2027 | On track |
| Family vacation | $1,150 | $2,400 | $1,250 | $250/mo | Jun 2027 | Apr 2027 | On track |
| Car down payment | $1,800 | $5,000 | $3,200 | $300/mo | Oct 2027 | Oct 2027 | On track |
| Kids college fund | $2,300 | $10,000 | $7,700 | $200/mo | Jun 2028 | Feb 2030 | Behind |

### The 50/30/20 split (November 2026, income $4,850)

Rule targets: needs 50% = **$2,425**, wants 30% = **$1,455**,
savings 20% = **$970**. Actuals: needs **$2,580**, wants **$714**,
savings **$1,556**.

- Actual needs = housing $1,350 + groceries $544 + transport $266 +
  utilities $303 + health $117 = **$2,580** (53% of income).
- Actual wants = dining $226 + entertainment $89 + clothing $110 +
  kids $162 + household $127 = **$714** (15% of income).
- Actual savings = income − spending = 4850 − 3294 = **$1,556**
  (32% of income).

Verdict, as the site prints it: **"Saving enough, but needs are
running above 50% of income."** The household saves well above the 20%
rule, but needs run $155 over the 50% line — mostly because rent is
$1,350. Wants are far under their 30% target, so the fix is not cutting
fun; it is the two over-budget envelopes, Dining and Utilities.

## How the numbers are computed

All of the math lives in `app/calc.js` — pure functions, no imports,
no I/O, no DOM — and every figure in this document was reproduced by
running those same functions against `app/data.js` in Node (see
"Verification" below). The pages never hardcode a total; `app/views.js`
calls these functions at render time from the current state.

- **`monthTotals(transactions, month)`** — filters the ledger to the
  month, sums income and expenses separately, and returns
  `{ income, spending, saved, rate }`. Saved = income − spending; rate
  = saved / income (0 when income is 0). November: income $4,850,
  spending $3,294, saved $1,556, rate 0.32.
- **`sumTransactions(list, type)`** — adds up amounts, optionally
  filtered to income or expense. Money is rounded to cents
  (`Math.round(n * 100) / 100`) wherever a division can produce
  fractions.
- **`categorySpend(transactions, month)`** — adds up expense amounts
  per category for the month, returning e.g.
  `{ housing: 1350, groceries: 544, … }`. The per-category table above
  is this function's output.
- **`budgetStatus(categories, spentByCat)`** — one row per category:
  `{ budget, spent, remaining, pct, over }`, where `remaining` =
  budget − spent, `pct` = spent / budget, and `over` is true when spent
  exceeds budget. Dining: 226/220 = 1.027 → 103%, over. Utilities:
  303/210 = 1.443 → 144%, over.
- **`billsDueNext(bills, paidSet, fromDate, days)`** — for each bill,
  takes its due day in the current month (or next month if that day
  already passed), keeps the ones falling inside the look-ahead window,
  and returns them sorted by due date with `daysAway` and a paid flag.
  The dashboard uses a 7-day window from 26 November 2026; the Bills
  page uses 30 days (26 Nov–26 Dec), so Dec 1 rent ($1,350) and Dec 21
  car insurance ($128) appear on the strip.
- **`goalProjection(goal)`** — the finish-date projection. `remaining`
  = target − saved. `monthsLeft` = ceil(remaining / monthly). The
  projected finish is that many whole months after November 2026, and
  `onTrack` is true when the projected date is on or before the goal's
  target date. `monthlyNeeded` = remaining / months from November 2026
  to the target date inclusive of the target month. Worked examples:
  - Emergency fund: remaining 6000 − 4250 = $1,750; 1750/400 = 4.375
    → 5 months → April 2027; months to target Jun 2027 = 8, so
    1750/8 = **$218.75/mo** needed — on track.
  - Family vacation: remaining 2400 − 1150 = $1,250; 1250/250 = 5
    months → April 2027; 1250/8 = **$156.25/mo** — on track.
  - Car down payment: remaining 5000 − 1800 = $3,200; 3200/300 =
    10.67 → 11 months → October 2027, exactly its target date;
    3200/12 = **$266.67/mo** — on track.
  - Kids college fund: remaining 10000 − 2300 = $7,700; 7700/200 =
    38.5 → 39 months → February 2030, past the June 2028 target —
    behind. Months to target = 20, so 7700/20 = **$385/mo** would be
    needed, nearly double the planned $200.
- **`sixMonthTrend(months)`** — turns the six-month history into
  `{ month, income, spending, saved }` rows by subtracting spending
  from income in each month (Jun $1,440, Jul $1,565, Aug $1,330,
  Sep $1,660, Oct $1,510, Nov $1,556).
- **`split5020(income, spending, actualNeeds, actualWants)`** —
  targets are 50% / 30% / 20% of income; actual savings is derived as
  income − spending so the three actuals always add up to income. The
  verdict follows the branch taken: savings ≥ 20% target and needs ≤
  50% → "On track…"; savings ≥ 20% but needs over 50% → "Saving
  enough, but needs are running above 50% of income." — the branch
  November takes.

## The rest of the code, module by module

- **`app/data.js`** — seed data only: household name, current month,
  the 10 categories with budgets, the 61 transactions, the 8 bills, the
  4 goals, and the 6-month history. No logic.
- **`app/store.js`** — state and persistence. State is
  `{ transactions, budgets, paidBills, goalExtra, month }`. Every
  mutating function (`addTransaction`, `updateTransaction`,
  `deleteTransaction`, `setBudget`, `toggleBillPaid`,
  `addContribution`, `setMonth`, `resetState`) returns a new state
  object and saves it before returning. Persistence key:
  **`family-ledger-v1`** in localStorage; on first run the seed is
  saved immediately, so a later visit finds the same ledger. Paid
  bills are keyed `billId|YYYY-MM` so each month's flags stay
  independent; goal contributions are stored as extra on top of the
  seed `saved`, so the seed figures in this document stay reproducible.
- **`app/format.js`** — formatting helpers only: `money` ($1,234.50),
  `money0` ($1,235), `pct` (34%), `shortDate` (Nov 3), `monthName`
  (November 2026), `daysUntil`, `clamp`. Dates are parsed from their
  strings directly, so results never shift with the viewer's timezone.
- **`app/charts.js`** — hand-rolled SVG builders, no chart library, no
  network: `barChart` (grouped income/spending bars, with a nice-max
  scale rounded up to a tidy step), `donutChart` (one ring segment per
  category, sized by share of the $3,294 total), `ringChart` (single
  progress ring — the dashboard's 93% budget-health ring, which turns
  red above 100%), and `miniBars` (the dashboard's six-month savings
  sparkline).
- **`app/views.js`** — hash router plus one render function per page.
  The household "today" is 26 November 2026, the last day covered by
  the seed ledger, so the upcoming-bill windows are computed from that
  date. The router maps `''` → Dashboard, `transactions` →
  Transactions, `budgets` → Budgets, `bills` → Bills, `goals` → Goals,
  `reports` → Reports, `planner` → Planner, and unknown routes fall
  back to the Dashboard. All controls are wired here: the transaction
  form (amount must be > $0, merchant non-empty), the bill paid
  toggles, the budget editors, the goal contribution buttons, and the
  planner sliders (which re-render the planner page without losing the
  slider being dragged).
- **`app/main.js`** — bootstrap only: runs the router on first load and
  on every hash change.
- **`app/index.html`** — shell: header with brand and the seven nav
  links, the `#app` mount point, footer, and links to `style.css` and
  `main.js` (module).
- **`app/style.css`** — all styling, responsive down to phone size
  (stacked nav, single column at ≤640px).

## Verification

Every figure in this document was computed by running the site's own
`calc.js` against `app/data.js` in Node (26 November 2026), not by hand:

- `monthTotals` → income 4850, spending 3294, saved 1556, rate 0.32.
- Transaction count 61 (59 expenses + 2 income).
- `categorySpend` → housing 1350, groceries 544, dining 226,
  transport 266, utilities 303, entertainment 89, health 117,
  clothing 110, kids 162, household 127 (sums to 3294).
- Budgets total 3550; bills total 1842.
- `sixMonthTrend` → saved Jun 1440, Jul 1565, Aug 1330, Sep 1660,
  Oct 1510, Nov 1556.
- `split5020(4850, 3294, 2580, 714)` → needs 2425 / wants 1455 /
  savings 970 vs actuals 2580 / 714 / 1556, verdict "Saving enough,
  but needs are running above 50% of income."
- `goalProjection` → Emergency fund Apr 2027, $218.75/mo needed;
  Family vacation Apr 2027, $156.25/mo; Car down payment Oct 2027,
  $266.67/mo; Kids college fund Feb 2030, $385/mo needed, behind.

Two cross-checks: the per-category spends add up to the month total
(1350+544+226+266+303+89+117+110+162+127 = 3294), and the needs/wants
split adds up to income (2580 + 714 + 1556 = 4850). The four Utilities
bills in the bills table (86 + 65 + 42 + 110 = 303) match the Utilities
spending total exactly, and the single Housing transaction (rent $1,350)
matches Housing spending exactly.

## Build notes

- Static site under `app/` (index.html, main.js, data.js, store.js,
  calc.js, format.js, charts.js, views.js, style.css), no build step,
  no network references: the site loads nothing from outside its own
  files (system font stack, no webfonts, no images except SVG drawn in
  code). A grep for `http` across `app/` returns zero matches.
- Screenshots in `screenshots/` are real renders of the site's own
  code in headless Chromium (desktop 1280×800 for Dashboard, Budgets
  and Reports; phone 390×844 for the Dashboard), each under 256 KiB,
  never edited.
- Entrypoint `main.ts` (Node 22 stdlib only) copies `app/` and
  `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json`
  via the kit's `vendor/makefun-frontend.ts`, unchanged.
- The household, its name, its merchants and its figures are fictional
  and made up for this example; any resemblance to a real family is
  coincidental.
