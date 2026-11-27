function round2(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return v === 0 ? 0 : v;
}

function addMonthsToBase(monthsToAdd) {
  // Base is Nov 2026 (CURRENT_MONTH); monthsToAdd is a whole count.
  const baseYear = 2026;
  const baseMonth = 11;
  const total = (baseYear * 12 + (baseMonth - 1)) + monthsToAdd;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  return String(year) + '-' + String(month).padStart(2, '0');
}

function monthsBetweenInclusive(fromKey, toKey) {
  const fp = String(fromKey).split('-').map(Number);
  const tp = String(toKey).split('-').map(Number);
  return (tp[0] - fp[0]) * 12 + (tp[1] - fp[1]) + 1;
}

export function sumTransactions(list, type) {
  if (!Array.isArray(list)) return 0;
  let total = 0;
  for (const tx of list) {
    if (!tx) continue;
    if (type && tx.type !== type) continue;
    total += Number(tx.amount) || 0;
  }
  return round2(total);
}

export function monthTotals(transactions, month) {
  const list = Array.isArray(transactions) ? transactions : [];
  const inMonth = list.filter((tx) => tx && typeof tx.date === 'string' && tx.date.startsWith(month));
  const income = sumTransactions(inMonth, 'income');
  const spending = sumTransactions(inMonth, 'expense');
  const saved = round2(income - spending);
  const rate = income === 0 ? 0 : round2(saved / income);
  return { income, spending, saved, rate };
}

export function categorySpend(transactions, month) {
  const out = {};
  const list = Array.isArray(transactions) ? transactions : [];
  for (const tx of list) {
    if (!tx || tx.type !== 'expense') continue;
    if (month && typeof tx.date === 'string' && !tx.date.startsWith(month)) continue;
    if (!tx.category) continue;
    out[tx.category] = round2((out[tx.category] || 0) + (Number(tx.amount) || 0));
  }
  for (const key of Object.keys(out)) {
    if (out[key] === 0) delete out[key];
  }
  return out;
}

export function budgetStatus(categories, spentByCat) {
  const spent = spentByCat || {};
  return (categories || []).map((cat) => {
    const s = round2(Number(spent[cat.id]) || 0);
    const budget = Number(cat.budget) || 0;
    const remaining = round2(budget - s);
    const pct = budget === 0 ? 0 : round2(s / budget);
    return {
      id: cat.id,
      name: cat.name,
      budget,
      spent: s,
      remaining,
      pct,
      over: s > budget,
    };
  });
}

export function billsDueNext(bills, paidSet, fromDate, days) {
  const paid = paidSet || {};
  const windowDays = Number(days) || 0;
  let fromParts;
  if (fromDate instanceof Date) {
    fromParts = [fromDate.getUTCFullYear(), fromDate.getUTCMonth() + 1, fromDate.getUTCDate()];
  } else if (typeof fromDate === 'string') {
    fromParts = fromDate.split('-').map(Number);
  } else {
    const now = new Date();
    fromParts = [now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()];
  }
  const fromYear = fromParts[0];
  const fromMonth = fromParts[1];
  const fromDay = fromParts[2] || 1;
  const fromMs = Date.UTC(fromYear, fromMonth - 1, fromDay);

  function dueDateFor(year, month, dueDay) {
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const day = Math.min(dueDay, lastDay);
    return { year, month, day, ms: Date.UTC(year, month - 1, day) };
  }

  const out = [];
  for (const bill of bills || []) {
    if (!bill) continue;
    let due = dueDateFor(fromYear, fromMonth, Number(bill.dueDay) || 1);
    if (due.ms < fromMs) {
      let y = fromYear;
      let m = fromMonth + 1;
      if (m > 12) { m = 1; y += 1; }
      due = dueDateFor(y, m, Number(bill.dueDay) || 1);
    }
    const daysAway = Math.round((due.ms - fromMs) / 86400000);
    if (daysAway < 0 || daysAway > windowDays) continue;
    const dueDate = String(due.year) + '-' + String(due.month).padStart(2, '0') + '-' + String(due.day).padStart(2, '0');
    const monthKey = String(due.year) + '-' + String(due.month).padStart(2, '0');
    out.push({
      bill,
      dueDate,
      daysAway,
      paid: Boolean(paid[bill.id + '|' + monthKey]),
    });
  }
  out.sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  return out;
}

export function monthsToGoal(target, saved, monthly) {
  const t = Number(target) || 0;
  const s = Number(saved) || 0;
  const m = Number(monthly) || 0;
  const remaining = t - s;
  if (remaining <= 0) return 0;
  if (m <= 0) return null;
  return Math.ceil(remaining / m);
}

export function goalProjection(goal) {
  const target = Number(goal.target) || 0;
  const saved = Number(goal.saved) || 0;
  const monthly = Number(goal.monthly) || 0;
  const targetDate = goal.targetDate || '';
  const remaining = round2(Math.max(0, target - saved));
  if (remaining === 0) {
    return { remaining: 0, monthsLeft: 0, projectedDate: '2026-11', onTrack: true, monthlyNeeded: 0 };
  }
  if (monthly <= 0) {
    let monthlyNeeded = 0;
    if (targetDate) {
      const monthsToTarget = monthsBetweenInclusive('2026-11', targetDate);
      monthlyNeeded = monthsToTarget > 0 ? round2(remaining / monthsToTarget) : remaining;
    }
    return { remaining, monthsLeft: null, projectedDate: null, onTrack: false, monthlyNeeded };
  }
  const monthsLeft = Math.ceil(remaining / monthly);
  const projectedDate = addMonthsToBase(monthsLeft);
  let monthlyNeeded = 0;
  if (targetDate) {
    const monthsToTarget = monthsBetweenInclusive('2026-11', targetDate);
    monthlyNeeded = monthsToTarget > 0 ? round2(remaining / monthsToTarget) : remaining;
  }
  const onTrack = targetDate ? projectedDate <= targetDate : true;
  return { remaining, monthsLeft, projectedDate, onTrack, monthlyNeeded };
}

export function sixMonthTrend(months) {
  return (months || []).map((row) => ({
    month: row.month,
    income: Number(row.income) || 0,
    spending: Number(row.spending) || 0,
    saved: round2((Number(row.income) || 0) - (Number(row.spending) || 0)),
  }));
}

export function split5020(income, spending, actualNeeds, actualWants) {
  const inc = Number(income) || 0;
  const spend = Number(spending) || 0;
  const needs = round2(inc * 0.5);
  const wants = round2(inc * 0.3);
  const savings = round2(inc * 0.2);
  const aNeeds = Number(actualNeeds) || 0;
  const aWants = Number(actualWants) || 0;
  const actualSavings = round2(inc - spend);
  const needsOver = aNeeds > needs;
  const savingLow = actualSavings < savings;
  let verdict;
  if (!needsOver && !savingLow) verdict = 'on-track';
  else if (needsOver && !savingLow) verdict = 'saving-enough-but-needs-over';
  else if (!needsOver && savingLow) verdict = 'needs-ok-but-saving-low';
  else verdict = 'both-off';
  return { needs, wants, savings, actualNeeds: aNeeds, actualWants: aWants, actualSavings, verdict };
}

function simulatePayoff(debts, extraPerMonth, strategy) {
  const extra = Math.max(0, Number(extraPerMonth) || 0);
  const items = (debts || []).map((d) => ({
    name: d.name,
    balance: round2(Number(d.balance) || 0),
    apr: Number(d.apr) || 0,
    minimum: round2(Number(d.minimum) || 0),
  }));
  const initialPrincipal = round2(items.reduce((s, d) => s + d.balance, 0));
  if (items.length === 0 || initialPrincipal === 0) {
    return { order: [], months: 0, totalInterest: 0, totalPaid: 0, neverPaysOff: false };
  }
  let totalInterest = 0;
  let totalPaid = 0;
  const order = [];
  let months = 0;

  function pickTarget(open) {
    if (strategy === 'avalanche') {
      const sorted = [...open].sort((a, b) => {
        if (b.apr !== a.apr) return b.apr - a.apr;
        return a.balance - b.balance;
      });
      return sorted[0];
    }
    const sorted = [...open].sort((a, b) => a.balance - b.balance);
    return sorted[0];
  }

  while (months < 600) {
    const openAtStart = items.filter((d) => d.balance > 0);
    if (openAtStart.length === 0) break;
    // Freed minimums: minimums of debts already paid off before this month.
    const freed = round2(items.filter((d) => d.balance === 0).reduce((s, d) => s + d.minimum, 0));
    months += 1;
    // 1. Accrue interest on every open debt.
    for (const d of items) {
      if (d.balance <= 0) continue;
      const interest = round2((d.balance * d.apr) / 100 / 12);
      d.balance = round2(d.balance + interest);
      totalInterest = round2(totalInterest + interest);
    }
    // 2. Pay each open debt's minimum (or its remaining balance if smaller).
    for (const d of items) {
      if (d.balance <= 0) continue;
      const pay = Math.min(d.minimum, d.balance);
      d.balance = round2(d.balance - pay);
      totalPaid = round2(totalPaid + pay);
      if (d.balance === 0) order.push(d.name);
    }
    // 3. Apply extra + freed minimums to the target debt, re-targeting as debts clear.
    let pool = round2(extra + freed);
    while (pool > 0) {
      const open = items.filter((d) => d.balance > 0);
      if (open.length === 0) break;
      const target = pickTarget(open);
      const pay = Math.min(pool, target.balance);
      target.balance = round2(target.balance - pay);
      totalPaid = round2(totalPaid + pay);
      pool = round2(pool - pay);
      if (target.balance === 0) order.push(target.name);
      if (pay === 0) break;
    }
  }

  const allPaid = items.every((d) => d.balance === 0);
  if (!allPaid) {
    return { order, months: null, totalInterest: round2(totalInterest), totalPaid: round2(totalPaid), neverPaysOff: true };
  }
  return { order, months, totalInterest: round2(totalInterest), totalPaid: round2(totalPaid), neverPaysOff: false };
}

export function debtPayoff(debts, extraPerMonth) {
  const snowball = simulatePayoff(debts, extraPerMonth, 'snowball');
  const avalanche = simulatePayoff(debts, extraPerMonth, 'avalanche');
  let recommendation;
  if (snowball.neverPaysOff && avalanche.neverPaysOff) recommendation = 'tie';
  else if (snowball.neverPaysOff) recommendation = 'avalanche';
  else if (avalanche.neverPaysOff) recommendation = 'snowball';
  else if (avalanche.totalInterest < snowball.totalInterest) recommendation = 'avalanche';
  else if (snowball.totalInterest < avalanche.totalInterest) recommendation = 'snowball';
  else recommendation = 'tie';
  return { snowball, avalanche, recommendation };
}
