# The Family Ledger — Household Budget

![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)
![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/rank.svg)
![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/reward.svg)

[Bounty: Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457)

Referral code: `m4psg5rh` — https://make.fun/r/m4psg5rh

## What it is

The Family Ledger is a household budget notebook for one fictional
family — the Alvarez household, November 2026. A static site with no
build step and no network requests, it tracks real money end to end:
$4,850 of income, $3,294 of spending across 61 transactions, $1,556
saved (a 32% savings rate), 10 monthly budget envelopes, 8 recurring
bills totalling $1,842, and 4 savings goals with projected finish dates.
Every figure is computed live from the ledger — add, edit or delete a
transaction and every page updates.

## The 7 pages

- **Dashboard** (`#/`): month summary cards (income, spending, saved,
  savings rate), a budget-health ring, top-5 category bars, bills due
  in the next 7 days, the latest 8 transactions, and a six-month
  savings mini-trend.
- **Transactions** (`#/transactions`): the full ledger — add, edit and
  delete transactions with a validated form, filter by category and
  month, search by merchant or note, a running-balance column, and a
  totals row.
- **Budgets** (`#/budgets`): one envelope per category with progress
  bars, spent/remaining, over-budget flags (Dining $6 over, Utilities
  $93 over), a rollover note, and a working edit-budget control.
- **Bills** (`#/bills`): eight recurring bills with due days and
  amounts, a paid/unpaid toggle that works and persists, a next-30-days
  strip, and a monthly bills total.
- **Goals** (`#/goals`): four savings goals with progress bars, a
  working add-contribution control, target dates and projected finish
  dates — the kids' college fund is honestly behind (needs $385/mo
  against a $200 plan) while the other three are on track.
- **Reports** (`#/reports`): a six-month income-vs-spending bar chart
  (inline SVG), a category donut, month-over-month change, best/worst
  month callouts, and top-spending insight lines.
- **Planner** (`#/planner`): a 50/30/20 rule calculator — income input
  and three sliders for the needs/wants/savings split, recomputed live
  against actual November spending, with a verdict line.

All changes persist in the browser (localStorage key
`family-ledger-v1`); a reset restores the November 2026 seed data.

## Run it

Serve `app/` with any static HTTP server — for example, from the repo
root:

```
node serve.ts
```

then open http://localhost:8080. Or hand it in with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

which copies `app/` and `screenshots/` and writes `dossier.json`.

## Files

- `app/index.html` — shell, navigation, footer
- `app/main.js` — bootstrap only (runs the router)
- `app/views.js` — hash router + one render function per page
- `app/data.js` — seed data: categories, 61 transactions, 8 bills, 4 goals, 6-month history
- `app/store.js` — state, localStorage load/save, add/edit/delete, bill toggles, contributions
- `app/calc.js` — pure money math: totals, per-category spend, savings rate, goal projection, 50/30/20 split
- `app/format.js` — money/date formatting helpers
- `app/charts.js` — hand-rolled SVG bar, donut, ring and mini-bar builders
- `app/style.css` — stylesheet, responsive down to phone size
- `main.ts` — entrypoint: copies `app/` + `screenshots/` and writes `dossier.json`
- `serve.ts` — small static server for local testing
- `methodology.md` — data model, worked examples, verified calculations
- `shots.json` — which views the screenshots show
