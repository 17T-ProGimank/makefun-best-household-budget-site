// calc.js — pure money math for The Family Ledger.
// No imports, no I/O, no DOM: every function takes plain data in and
// returns plain data out, so results are trivially testable and the
// methodology document can reproduce each number by hand.
//
// Money is handled in whole dollars throughout the seed data, but the
// functions round to cents where a division can produce fractions.

function round2(n) {
  return Math.round(n * 100) / 100;
}

function isMonth(tx, month) {
  return typeof tx.date === 'string' && tx.date.slice(0, 7) === month;
}

// Sum the amounts of the given transactions. When `type` is given
// ('income' or 'expense') only transactions of that type are counted;
// otherwise every transaction in the list is summed.
export function sumTransactions(list, type) {
  let total = 0;
  for (const tx of list || []) {
    if (type && tx.type !== type) continue;
    total += Number(tx.amount) || 0;
  }
  return round2(total);
}

// Totals for one month (month is 'YYYY-MM').
// Returns { income, spending, saved, rate } where rate is the savings
// rate as a fraction of income (0.32 = 32%), 0 when income is 0.
export function monthTotals(transactions, month) {
  const monthTx = (transactions || []).filter((tx) => isMonth(tx, month));
  const income = sumTransactions(monthTx, 'income');
  const spending = sumTransactions(monthTx, 'expense');
  const saved = round2(income - spending);
  const rate = income > 0 ? round2(saved / income) : 0;
  return { income, spending, saved, rate };
}

// Actual spend per category for one month.
// Returns a plain object: { housing: 1350, groceries: 544, ... }.
// Categories with no spending in the month are absent.
export function categorySpend(transactions, month) {
  const spent = {};
  for (const tx of transactions || []) {
    if (tx.type !== 'expense' || !isMonth(tx, month)) continue;
    spent[tx.category] = round2((spent[tx.category] || 0) + (Number(tx.amount) || 0));
  }
  return spent;
}

// Compare each category's budget against what was actually spent.
// `spentByCat` is the object returned by categorySpend.
// Returns one row per category, in the order given:
// { id, name, budget, spent, remaining, pct, over }
// pct is spent/budget as a fraction (1.03 = 103%); over is true when
// spent is above budget.
export function budgetStatus(categories, spentByCat) {
  return (categories || []).map((cat) => {
    const spent = round2(spentByCat[cat.id] || 0);
    const budget = Number(cat.budget) || 0;
    return {
      id: cat.id,
      name: cat.name,
      budget,
      spent,
      remaining: round2(budget - spent),
      pct: budget > 0 ? round2(spent / budget) : 0,
      over: spent > budget,
    };
  });
}

// Which bills are coming up soon, and when.
// `paidSet` is an object like { 'b03|2026-11': true }.
// `fromDate` is a Date (or ISO string) to count from; `days` is the
// look-ahead window. A bill due within the window is listed once, with
// its calendar date in the month of `fromDate` (or the next month when
// its due day already passed this month). The list is sorted by due
// date and each entry is { bill, dueDate: 'YYYY-MM-DD', daysAway, paid }.
export function billsDueNext(bills, paidSet, fromDate, days) {
  const from = fromDate instanceof Date ? fromDate : new Date(fromDate);
  const fromDay = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(fromDay);
  end.setDate(end.getDate() + (days || 30));
  const upcoming = [];

  for (const bill of bills || []) {
    // First candidate: this month. If it already passed, try next month.
    let due = new Date(from.getFullYear(), from.getMonth(), bill.dueDay);
    if (due < fromDay) due = new Date(from.getFullYear(), from.getMonth() + 1, bill.dueDay);
    if (due < fromDay || due > end) continue;
    const monthKey = due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0');
    const daysAway = Math.round((due - fromDay) / 86400000);
    upcoming.push({
      bill,
      dueDate: due.getFullYear() + '-' + String(due.getMonth() + 1).padStart(2, '0') + '-' + String(due.getDate()).padStart(2, '0'),
      daysAway,
      paid: !!(paidSet && paidSet[bill.id + '|' + monthKey]),
    });
  }

  upcoming.sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  return upcoming;
}

// Project when a savings goal finishes at its current monthly pace.
// `goal` is { target, saved, monthly, targetDate }.
// Returns { remaining, monthsLeft, projectedDate: 'YYYY-MM',
//   onTrack, monthlyNeeded } where onTrack compares the projected
// finish against the goal's targetDate, and monthlyNeeded is what the
// household would have to save each month to hit the target on time
// (0 when the goal is already funded or the target date has passed).
// The projection starts from the current month (2026-11) and counts
// whole months forward; monthsLeft is at least 1 for an unfinished goal.
export function goalProjection(goal) {
  const remaining = round2(Math.max(0, goal.target - goal.saved));
  if (remaining <= 0) {
    return { remaining: 0, monthsLeft: 0, projectedDate: '2026-11', onTrack: true, monthlyNeeded: 0 };
  }
  const monthly = Number(goal.monthly) || 0;
  if (monthly <= 0) {
    // No monthly contribution set: no finish date can be projected.
    // monthlyNeeded still tells the household what the target date demands.
    const base = new Date(2026, 10, 1); // November 2026
    const target = new Date(Number(goal.targetDate.slice(0, 4)), Number(goal.targetDate.slice(5, 7)) - 1, 1);
    const monthsToTarget = (target.getFullYear() - base.getFullYear()) * 12 + (target.getMonth() - base.getMonth()) + 1;
    return {
      remaining,
      monthsLeft: null,
      projectedDate: null,
      onTrack: false,
      monthlyNeeded: monthsToTarget > 0 ? round2(remaining / monthsToTarget) : remaining,
    };
  }
  const monthsLeft = Math.ceil(remaining / monthly);
  // Projected finish: monthsLeft months after November 2026.
  const base = new Date(2026, 10, 1); // November 2026
  const finish = new Date(base.getFullYear(), base.getMonth() + monthsLeft, 1);
  const projectedDate = finish.getFullYear() + '-' + String(finish.getMonth() + 1).padStart(2, '0');
  const onTrack = projectedDate <= goal.targetDate;
  // Months from November 2026 to the target date, inclusive of the
  // target month itself.
  const target = new Date(Number(goal.targetDate.slice(0, 4)), Number(goal.targetDate.slice(5, 7)) - 1, 1);
  const monthsToTarget = (target.getFullYear() - base.getFullYear()) * 12 + (target.getMonth() - base.getMonth()) + 1;
  const monthlyNeeded = monthsToTarget > 0 ? round2(remaining / monthsToTarget) : remaining;
  return { remaining, monthsLeft, projectedDate, onTrack, monthlyNeeded };
}

// Turn the six-month history into per-month rows with savings filled in:
// [{ month, income, spending, saved }].
export function sixMonthTrend(months) {
  return (months || []).map((m) => ({
    month: m.month,
    income: Number(m.income) || 0,
    spending: Number(m.spending) || 0,
    saved: round2((Number(m.income) || 0) - (Number(m.spending) || 0)),
  }));
}

// The 50/30/20 rule: needs 50%, wants 30%, savings 20% of income.
// Categories counted as needs: housing, groceries, transport, utilities,
// health. Wants: dining, entertainment, clothing, kids, household.
// `spending` is the month's total spend; per-category spend is not
// needed here because the split compares the recommended dollar amounts
// against the actual totals passed in by the caller through the
// `actual` object. Simpler signature: pass income, spending, and the
// actual needs/wants dollar amounts; the function returns the rule's
// targets, the actuals, and a one-line verdict.
// To keep the call site honest, actualSavings is derived as
// income - spending, so the three actuals always add up to income.
export function split5020(income, spending, actualNeeds, actualWants) {
  const inc = Number(income) || 0;
  const needs = round2(inc * 0.5);
  const wants = round2(inc * 0.3);
  const savings = round2(inc * 0.2);
  const aNeeds = round2(Number(actualNeeds) || 0);
  const aWants = round2(Number(actualWants) || 0);
  const aSavings = round2(inc - (Number(spending) || 0));
  let verdict;
  if (aSavings >= savings && aNeeds <= needs) {
    verdict = 'On track — savings meet the 20% rule and needs stay inside 50%.';
  } else if (aSavings >= savings) {
    verdict = 'Saving enough, but needs are running above 50% of income.';
  } else if (aNeeds <= needs) {
    verdict = 'Needs are inside 50%, but savings are below the 20% target.';
  } else {
    verdict = 'Needs are over 50% and savings are below 20% — trim wants first.';
  }
  return {
    needs,
    wants,
    savings,
    actualNeeds: aNeeds,
    actualWants: aWants,
    actualSavings: aSavings,
    verdict,
  };
}
