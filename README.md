# The Family Ledger — Household Budget Site

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A household budget site for the Alvarez family, November 2026 — built for
the [make.fun bounty "Make the best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457)
(`best-household-budget-site-20261126-1457`). Referral code: `m4psg5rh`
(https://make.fun/r/m4psg5rh).

Every dollar has a job: $4,850 in, $3,294 out, $1,556 saved (32%). After
bills, $3,008 is left. All money math is real, worked out in
[`methodology.md`](methodology.md), and verified against the shipped code.

## Tour — 9 pages

1. **Dashboard** (`#/`) — the answer first: "After bills, you have
   $3,008 left", a "What to do this week" action list (fix Utilities'
   $93 overage from Groceries, Rent due Dec 1, move $400 to the
   Emergency fund), five KPI cards including "Safe to spend $64/day",
   the 6-month income-vs-spending chart with a narrative caption, a
   50/30/20 rule check (needs 53%, wants 15%, savings 32%), the
   budget-health ring (93% of the $3,550 budget used) with a plain-language
   caption, top-5 category bars, bills due in the next 7 days, and the
   latest transactions.
2. **Transactions** (`#/transactions`) — the full 61-row November ledger
   with running balance; add, edit, and delete transactions; filter by
   category and month; search by merchant or note.
3. **Budgets** (`#/budgets`) — one row per category with spent/remaining
   and over-budget flags (Dining $6 over, Utilities $93 over); edit any
   budget inline.
4. **Bills** (`#/bills`) — 8 recurring bills ($1,842/mo) with working
   paid/unpaid toggles, a next-30-days strip, and a **November 2026 bill
   calendar** (new in round 3) with due-day markers and paid strike-through.
5. **Goals** (`#/goals`) — 4 savings goals with progress bars, add-a-
   contribution controls, projected finish dates, and a **Savings Goal
   Simulator** slider per goal. The college fund is honestly behind at
   $200/mo — it needs $385/mo to hit June 2028.
6. **Reports** (`#/reports`) — 6-month income-vs-spending chart, category
   donut, month-over-month change, best/worst month callouts, and
   **export/import**: download the ledger as JSON and import it back.
7. **Planner** (`#/planner`) — 50/30/20 calculator with live sliders and
   verdict, plus a **What-If Simulator** (new in round 3): cut a category
   by $X/mo and see the new spending, saving, savings rate, and annual
   saving. Cut Dining by $50 → spending $3,244, saving $1,606, rate 33.1%,
   $600/yr.
8. **Debt Planner** (`#/debts`) — snowball vs avalanche payoff comparison
   with live timelines and total interest. Seeded with 3 clearly-labelled
   example debts; with those seeds the two strategies tie (31 months,
   $1,321.48 interest) — the page says so honestly.
9. **Subscriptions** (`#/subscriptions`, new in round 3) — a recurring-
   subscription audit: 5 charges already in the November ledger, $364/mo
   ($4,368/yr, 11.1% of November spending). Cancel/Keep toggles are a
   what-if that shows the potential yearly saving without changing
   November's actuals.

## Run it

```sh
node serve.ts        # serves app/ on http://localhost:8080
```

Then open http://localhost:8080 in a browser. No build step, no network
requests, no dependencies — static files under `app/` plus system fonts.
State persists in the browser's localStorage; use Reset on the Transactions
page to restore the seed data.

To package the entry (what the grader runs):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # copies app/ + screenshots/, writes out/dossier.json
```

## Files

| Path | What it is |
|---|---|
| `app/index.html` | Shell, nav (9 links), mount point, footer |
| `app/style.css` | Design tokens, layout, responsive breakpoints, calendar grid, hero / rule-check / caption styles |
| `app/data.js` | Seed data: categories, 61 transactions, 8 bills, 4 goals, 6 months, 3 example debts, 5 subscriptions |
| `app/store.js` | State, localStorage, edits, bill/subscription toggles, contributions, debts, export/import |
| `app/calc.js` | Pure money math: totals, budgets, goals, 50/30/20, debt payoff, subscriptions, what-if, calendar, safe-to-spend-per-day |
| `app/charts.js` | SVG bar, donut, ring, and mini-bar chart builders |
| `app/views.js` | Router + one render function per page + control wiring; dashboard hero, action list, 50/30/20 block, narrative captions |
| `app/format.js` | Money and date formatting helpers |
| `app/main.js` | Bootstrap only |
| `methodology.md` | Model + every worked example, verified |
| `main.ts` | Entrypoint: packages `app/` + `screenshots/` and writes `dossier.json` |
| `serve.ts` | Tiny local static server for testing |
| `vendor/makefun-frontend.ts` | make.fun frontend helper (from the kit starter) |
| `shots.json` | Screenshot list |
| `LICENSE` | MIT |
