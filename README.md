# The Family Ledger — Household Budget

[![make.fun](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/17T-ProGimank/makefun-best-household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

A household budget site for the Alvarez family, November 2026 — built for the
[make.fun bounty "Make the best household budget site"](https://make.fun/bounty/best-household-budget-site-20261126-1457).
Static files, no build step, no network requests: it runs offline in a desktop
or phone browser from its own files.

Referral: [make.fun/r/m4psg5rh](https://make.fun/r/m4psg5rh) (code `m4psg5rh`).

## What it does

Eight pages, all linked from the top nav, all working with real figures:

- **Dashboard** — month summary (income $4,850, spending $3,294, saved $1,556,
  32% savings rate), budget-health ring (93% of the $3,550 budget), top-5
  category bars, upcoming bills, latest transactions, 6-month savings trend.
- **Transactions** — the full 61-row ledger with running balance; add, edit
  and delete transactions; filter by category and month; search by merchant
  or note.
- **Budgets** — one row per category with progress bars, spent/remaining and
  over-budget flags (Dining $6 over, Utilities $93 over); edit any budget.
- **Bills** — 8 recurring bills ($1,842/month) with working paid/unpaid
  toggles that persist, plus a next-30-days strip.
- **Goals** — 4 savings goals with progress bars, contributions, projected
  finish dates, and a **Savings Goal Simulator**: a slider per goal that
  live-updates months-to-goal and finish date. The college fund is honestly
  behind — it needs $385/month to hit Jun 2028.
- **Reports** — 6-month income-vs-spending chart, category donut,
  month-over-month change, best/worst month callouts, and **Export ledger as
  JSON / Import it back**.
- **Planner** — a 50/30/20 calculator: income input and sliders, live split
  vs actual November spend, with a verdict line.
- **Debt Planner** *(new in round 2)* — snowball-vs-avalanche payoff
  comparison with payoff order, months to debt-free and total interest,
  computed live. Seeded with 3 clearly-labelled example debts; with $100
  extra a month the two strategies tie at 31 months and $1,329.60 interest —
  the planner says so instead of inventing a difference.

Everything persists in localStorage; all money math is in `app/calc.js` and
documented with worked examples in `methodology.md`.

## Run it

```sh
node serve.ts          # http://localhost:8080/
```

Or serve `app/` with any static server. Open `app/index.html` directly also
works (hash routing, no server needed for the pages themselves).

To hand in the entry (what the grader runs):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts   # copies app/ + screenshots/, writes out/dossier.json
```

## Files

| File | What it is |
|---|---|
| `app/index.html` | Shell, nav (8 links), mount point, footer |
| `app/style.css` | All styling, responsive breakpoints |
| `app/data.js` | Seed data only: 61 transactions, 8 bills, 4 goals, 3 example debts, 6 months |
| `app/store.js` | State, localStorage, add/edit/delete, debts, export/import |
| `app/calc.js` | Pure money math: totals, budgets, goals, 50/30/20, debt payoff |
| `app/charts.js` | SVG bar, donut, ring and mini-bar builders |
| `app/views.js` | Router, one render function per page, all control wiring |
| `app/format.js` | Money/date formatting helpers |
| `app/main.js` | Bootstrap only |
| `main.ts` | Entrypoint: copies app/ + screenshots/ to the output dir, writes dossier.json |
| `serve.ts` | Small static server for local testing |
| `methodology.md` | Model and worked examples for every figure |
| `vendor/makefun-frontend.ts` | make.fun dossier library, copied from the kit unchanged |
| `shots.json` | Which views the screenshots were taken of |
| `LICENSE` | MIT |

## License

MIT — see `LICENSE`.
