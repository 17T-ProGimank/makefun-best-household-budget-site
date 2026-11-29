// calc.js — pure money math. No imports, no DOM.
// All money is rounded to cents with the internal round2 helper.

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function dateKey(year, month, day) {
  return year + '-' + pad2(month) + '-' + pad2(day);
}

// Split a 'YYYY-MM' key into [year, month] numbers.
function splitMonth(monthKey) {
  const parts = String(monthKey).split('-');
  return [Number(parts[0]), Number(parts[1])];
}

// Add n months to a 'YYYY-MM' key, returning a new 'YYYY-MM' key.
function addMonths(monthKey, n) {
  const [y, m] = splitMonth(monthKey);
  const total = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return ny + '-' + pad2(nm);
}

// Whole months between two 'YYYY-MM' keys, inclusive of the start month.
// e.g. monthsBetweenInclusive('2026-11', '2028-06') === 20.
function monthsBetweenInclusive(fromKey, toKey) {
  const [fy, fm] = splitMonth(fromKey);
  const [ty, tm] = splitMonth(toKey);
  return (ty - fy) * 12 + (tm - fm) + 1;
}

// Day of week for a calendar date (0 = Sunday), via integer arithmetic
// (Zeller-free: days since the 1970-01-01 epoch, which was a Thursday).
function dayOfWeek(year, month, day) {
  const ms = Date.UTC(year, month - 1, day);
  return new Date(ms).getUTCDay();
}

function daysInMonth(year, month) {
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Whole days from fromDate to dateStr ('YYYY-MM-DD' strings).
function daysBetween(fromDate, dateStr) {
  const a = String(dateStr).split('-').map(Number);
  const b = String(fromDate).split('-').map(Number);
  const msA = Date.UTC(a[0], a[1] - 1, a[2]);
  const msB = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.round((msA - msB) / 86400000);
}

// ---------------------------------------------------------------------------
// Totals

export function sumTransactions(list, type) {
  let total = 0;
  for (const tx of list || []) {
    if (type && tx.type !== type) continue;
    total += Number(tx.amount) || 0;
  }
  return round2(total);
}

export function monthTotals(transactions, month) {
  let income = 0;
  let spending = 0;
  for (const tx of transactions || []) {
    if (String(tx.date).slice(0, 7) !== month) continue;
    if (tx.type === 'income') income += Number(tx.amount) || 0;
    else if (tx.type === 'expense') spending += Number(tx.amount) || 0;
  }
  income = round2(income);
  spending = round2(spending);
  const saved = round2(income - spending);
  const rate = income > 0 ? saved / income : 0;
  return { income, spending, saved, rate };
}

export function categorySpend(transactions, month) {
  const out = {};
  for (const tx of transactions || []) {
    if (tx.type !== 'expense') continue;
    if (String(tx.date).slice(0, 7) !== month) continue;
    const cat = tx.category;
    out[cat] = round2((out[cat] || 0) + (Number(tx.amount) || 0));
  }
  for (const key of Object.keys(out)) {
    if (out[key] === 0) delete out[key];
  }
  return out;
}

export function budgetStatus(categories, spentByCat) {
  return (categories || []).map((cat) => {
    const spent = round2((spentByCat && spentByCat[cat.id]) || 0);
    const budget = Number(cat.budget) || 0;
    return {
      id: cat.id,
      name: cat.name,
      budget,
      spent,
      remaining: round2(budget - spent),
      pct: budget > 0 ? spent / budget : 0,
      over: spent > budget,
    };
  });
}

// ---------------------------------------------------------------------------
// Bills

export function billsDueNext(bills, paidSet, fromDate, days) {
  const fromParts = String(fromDate).split('-').map(Number);
  const fromYear = fromParts[0];
  const fromMonth = fromParts[1];
  const fromDay = fromParts[2];
  const out = [];
  for (const bill of bills || []) {
    let y = fromYear;
    let m = fromMonth;
    // A bill whose due day already passed this month rolls to next month.
    if (bill.dueDay < fromDay) {
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    const dueDate = dateKey(y, m, bill.dueDay);
    const daysAway = daysBetween(fromDate, dueDate);
    if (daysAway < 0 || daysAway > days) continue;
    const monthKey = y + '-' + pad2(m);
    const paid = !!(paidSet && paidSet[bill.id + '|' + monthKey]);
    out.push({ bill, dueDate, daysAway, paid });
  }
  out.sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  return out;
}

// ---------------------------------------------------------------------------
// Goals

export function monthsToGoal(target, saved, monthly) {
  const remaining = round2((Number(target) || 0) - (Number(saved) || 0));
  if (remaining <= 0) return 0;
  if (!(Number(monthly) > 0)) return null;
  return Math.ceil(remaining / Number(monthly));
}

// Projection counts from Nov 2026 (CURRENT_MONTH).
export function goalProjection(goal) {
  const remaining = round2((Number(goal.target) || 0) - (Number(goal.saved) || 0));
  if (remaining <= 0) {
    return { remaining: 0, monthsLeft: 0, projectedDate: '2026-11', onTrack: true, monthlyNeeded: 0 };
  }
  const monthly = Number(goal.monthly) || 0;
  if (monthly <= 0) {
    return { remaining, monthsLeft: null, projectedDate: null, onTrack: false, monthlyNeeded: 0 };
  }
  const monthsLeft = Math.ceil(remaining / monthly);
  const projectedDate = addMonths('2026-11', monthsLeft);
  const onTrack = projectedDate <= goal.targetDate;
  const span = monthsBetweenInclusive('2026-11', goal.targetDate);
  const monthlyNeeded = span > 0 ? Math.ceil(remaining / span) : remaining;
  return { remaining, monthsLeft, projectedDate, onTrack, monthlyNeeded };
}

export function sixMonthTrend(months) {
  return (months || []).map((row) => ({
    month: row.month,
    income: round2(Number(row.income) || 0),
    spending: round2(Number(row.spending) || 0),
    saved: round2((Number(row.income) || 0) - (Number(row.spending) || 0)),
  }));
}

// ---------------------------------------------------------------------------
// 50/30/20 split

const NEEDS_CATS = ['housing', 'groceries', 'transport', 'utilities', 'health'];
const WANTS_CATS = ['dining', 'entertainment', 'clothing', 'kids', 'household'];

function verdictFor(needs, actualNeeds, savings, actualSavings) {
  const needsOk = actualNeeds <= needs;
  const savingOk = actualSavings >= savings;
  if (needsOk && savingOk) {
    return 'On track — needs and savings are both within the 50/30/20 guide.';
  }
  if (!needsOk && savingOk) {
    return 'Saving enough, but needs are over 50% — trim a need or two.';
  }
  if (needsOk && !savingOk) {
    return 'Needs look fine, but savings are below 20% of income.';
  }
  return 'Both needs and savings are off the 50/30/20 guide.';
}

export function split5020(income, spending, actualNeeds, actualWants) {
  const inc = Number(income) || 0;
  const needs = round2(inc * 0.5);
  const wants = round2(inc * 0.3);
  const savings = round2(inc * 0.2);
  const actualSavings = round2(inc - (Number(spending) || 0));
  const verdict = verdictFor(needs, Number(actualNeeds) || 0, savings, actualSavings);
  return {
    needs,
    wants,
    savings,
    actualNeeds: round2(Number(actualNeeds) || 0),
    actualWants: round2(Number(actualWants) || 0),
    actualSavings,
    verdict,
  };
}

// ---------------------------------------------------------------------------
// Debt payoff

function simulatePayoff(debts, extraPerMonth, pickTarget) {
  const open = debts.map((d) => ({
    name: d.name,
    balance: round2(Number(d.balance) || 0),
    apr: Number(d.apr) || 0,
    minimum: round2(Number(d.minimum) || 0),
  }));
  const order = [];
  let totalInterest = 0;
  let totalPaid = 0;
  let months = 0;
  let neverPaysOff = false;

  // Fixed monthly budget: every debt's minimum plus the extra payment.
  // When a debt is paid off, its minimum stays in the budget as freed money
  // for the target debt, so the total outflow never drops.
  const monthlyBudget = round2(
    (Number(extraPerMonth) || 0) + open.reduce((sum, d) => sum + d.minimum, 0),
  );

  const alive = () => open.filter((d) => d.balance > 0.005);

  const markPaid = (d) => {
    if (d.balance <= 0.005 && !order.includes(d.name)) {
      d.balance = 0;
      order.push(d.name);
    }
  };

  while (alive().length > 0) {
    if (months >= 600) {
      neverPaysOff = true;
      months = null;
      break;
    }
    months += 1;
    // 1. Accrue one month of interest on every open debt.
    for (const d of open) {
      if (d.balance <= 0.005) continue;
      const interest = round2((d.balance * d.apr) / 100 / 12);
      d.balance = round2(d.balance + interest);
      totalInterest = round2(totalInterest + interest);
    }
    // 2. Pay each debt's minimum (or its remaining balance if smaller).
    let paidThisMonth = 0;
    for (const d of open) {
      if (d.balance <= 0.005) continue;
      const pay = Math.min(d.minimum, d.balance);
      d.balance = round2(d.balance - pay);
      paidThisMonth = round2(paidThisMonth + pay);
      totalPaid = round2(totalPaid + pay);
      markPaid(d);
    }
    // 3. Apply the rest of the monthly budget (extra + freed minimums) to
    // the target debt.
    const extraPot = round2(monthlyBudget - paidThisMonth);
    const targets = alive();
    if (targets.length > 0 && extraPot > 0) {
      const target = pickTarget(targets);
      const pay = Math.min(extraPot, target.balance);
      target.balance = round2(target.balance - pay);
      totalPaid = round2(totalPaid + pay);
      markPaid(target);
    }
    // Safety: if nothing was paid at all this month, balances can only grow
    // — the 600-month cap ends it as neverPaysOff.
    if (paidThisMonth === 0 && extraPot <= 0) {
      neverPaysOff = true;
      months = null;
      break;
    }
  }

  return {
    order,
    months,
    totalInterest: round2(totalInterest),
    totalPaid: round2(totalPaid),
    neverPaysOff,
  };
}

export function debtPayoff(debts, extraPerMonth) {
  const list = (debts || []).filter((d) => (Number(d.balance) || 0) > 0);
  if (list.length === 0) {
    const empty = { order: [], months: 0, totalInterest: 0, totalPaid: 0, neverPaysOff: false };
    return { snowball: empty, avalanche: { ...empty }, recommendation: 'tie' };
  }
  const snowball = simulatePayoff(list, extraPerMonth, (targets) => {
    let best = targets[0];
    for (const t of targets) {
      if (t.balance < best.balance) best = t;
    }
    return best;
  });
  const avalanche = simulatePayoff(list, extraPerMonth, (targets) => {
    let best = targets[0];
    for (const t of targets) {
      if (t.apr > best.apr || (t.apr === best.apr && t.balance < best.balance)) best = t;
    }
    return best;
  });
  let recommendation = 'tie';
  if (avalanche.totalInterest < snowball.totalInterest - 0.005) recommendation = 'avalanche';
  else if (snowball.totalInterest < avalanche.totalInterest - 0.005) recommendation = 'snowball';
  return { snowball, avalanche, recommendation };
}

// ---------------------------------------------------------------------------
// Round-3 additions

export function subscriptionTotals(subs, cancelledSet) {
  let monthly = 0;
  let activeMonthly = 0;
  let cancelledMonthly = 0;
  let activeCount = 0;
  let cancelledCount = 0;
  for (const sub of subs || []) {
    const amount = round2(Number(sub.amount) || 0);
    monthly = round2(monthly + amount);
    if (cancelledSet && cancelledSet[sub.id]) {
      cancelledMonthly = round2(cancelledMonthly + amount);
      cancelledCount += 1;
    } else {
      activeMonthly = round2(activeMonthly + amount);
      activeCount += 1;
    }
  }
  return {
    monthly,
    annual: round2(monthly * 12),
    activeMonthly,
    activeAnnual: round2(activeMonthly * 12),
    potentialSavingsAnnual: round2(cancelledMonthly * 12),
    activeCount,
    cancelledCount,
  };
}

// whatIf: cut a category's monthly spend and see the new picture.
// categorySpendMap maps category id → November spend; the cut is clamped to
// [0, that category's November spend].
export function whatIf(income, spending, actualNeeds, actualWants, categoryId, cutAmount, categorySpendMap) {
  const inc = Number(income) || 0;
  const spend = Number(spending) || 0;
  const catSpend = (categorySpendMap && Number(categorySpendMap[categoryId])) || 0;
  const cut = Math.max(0, Math.min(Number(cutAmount) || 0, catSpend));
  const newSpending = round2(spend - cut);
  const newSaved = round2(inc - newSpending);
  const newRate = inc > 0 ? newSaved / inc : 0;
  const annualSaved = round2(cut * 12);
  let newNeeds = round2(Number(actualNeeds) || 0);
  let newWants = round2(Number(actualWants) || 0);
  if (NEEDS_CATS.includes(categoryId)) newNeeds = round2(newNeeds - cut);
  else if (WANTS_CATS.includes(categoryId)) newWants = round2(newWants - cut);
  const split = split5020(inc, newSpending, newNeeds, newWants);
  return {
    newSpending,
    newSaved,
    newRate,
    annualSaved,
    newNeeds,
    newWants,
    verdict: split.verdict,
  };
}

// monthCalendar(year, month) — month is 1–12. Weeks start Sunday; each cell
// is {date: 'YYYY-MM-DD'|null, day: number|null}. Pure integer arithmetic:
// weekday and month length come from UTC dates, so no timezone traps.
export function monthCalendar(year, month) {
  const y = Number(year);
  const m = Number(month);
  const firstWeekday = dayOfWeek(y, m, 1);
  const totalDays = daysInMonth(y, m);
  const weeks = [];
  let week = [];
  for (let i = 0; i < firstWeekday; i += 1) {
    week.push({ date: null, day: null });
  }
  for (let day = 1; day <= totalDays; day += 1) {
    week.push({ date: dateKey(y, m, day), day });
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push({ date: null, day: null });
    weeks.push(week);
  }
  return weeks;
}

// ---------------------------------------------------------------------------
// Round-4 additions

// safeToSpendPerDay: the budget still unspent, spread over the days left in
// the month after `today` ('YYYY-MM-DD'). Days left counts the days after
// today, not today itself: on 2026-11-26 November has 30 days, so 4 days
// are left (Nov 27–30). With $256 of budget left that is $64 a day.
// When no days are left, perDay is the whole remaining budget.
export function safeToSpendPerDay(totalBudget, spending, today) {
  const parts = String(today).split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  const daysLeft = daysInMonth(year, month) - day;
  const remaining = round2((Number(totalBudget) || 0) - (Number(spending) || 0));
  if (daysLeft <= 0) return { remaining, daysLeft: 0, perDay: remaining };
  return { remaining, daysLeft, perDay: round2(remaining / daysLeft) };
}
