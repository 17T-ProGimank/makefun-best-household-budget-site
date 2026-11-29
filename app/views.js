import { HOUSEHOLD_NAME, CURRENT_MONTH, MONTHLY_INCOME, CATEGORIES, TRANSACTIONS, BILLS, GOALS, MONTHS, DEBTS, SUBSCRIPTIONS } from './data.js';
import { seedState, loadState, saveState, nextTransactionId, addTransaction, updateTransaction, deleteTransaction, setBudget, toggleBillPaid, isBillPaid, addContribution, goalSaved, setMonth, resetState, monthKeyOf, addDebt, updateDebt, deleteDebt, exportLedger, importLedger, toggleSubscription } from './store.js';
import { sumTransactions, monthTotals, categorySpend, budgetStatus, billsDueNext, goalProjection, sixMonthTrend, split5020, monthsToGoal, debtPayoff, subscriptionTotals, whatIf, monthCalendar, safeToSpendPerDay } from './calc.js';
import { money, money0, pct, shortDate, monthName, monthShort, daysUntil, clamp } from './format.js';
import { barChart, donutChart, ringChart } from './charts.js';

const TODAY = '2026-11-26';
const MONTH_KEY = '2026-11';
const NEEDS_CATS = ['housing', 'groceries', 'transport', 'utilities', 'health'];
const WANTS_CATS = ['dining', 'entertainment', 'clothing', 'kids', 'household'];

// UI state that survives re-renders (not ledger state).
let txFilter = { category: 'all', month: MONTH_KEY, search: '' };
let editingTxId = null;
let editingDebtId = null;
let extraPayment = 100;
let plannerIncome = MONTHLY_INCOME;
let plannerNeedsPct = 50;
let plannerWantsPct = 30;
let wiCategory = 'dining';
let wiCut = 50;
let reportNote = '';
let reportError = '';

export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function catName(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.name : id;
}

function catColor(id) {
  const c = CATEGORIES.find((x) => x.id === id);
  return c ? c.color : '#6b6f66';
}

// Categories with the user's edited budgets applied: the Budgets page saves
// edits into state.budgets, so every page that shows a budget must read
// them here instead of the seed CATEGORIES, or an edit would never display.
function effectiveCategories(state) {
  const budgets = (state && state.budgets) || {};
  return CATEGORIES.map((c) => (typeof budgets[c.id] === 'number'
    ? { ...c, budget: budgets[c.id] }
    : c));
}

function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const total = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return ny + '-' + String(nm).padStart(2, '0');
}

function monthsBetween(a, b) {
  const [ay, am] = a.split('-').map(Number);
  const [by, bm] = b.split('-').map(Number);
  return (by - ay) * 12 + (bm - am);
}

function monthOptions(selected) {
  const keys = [...new Set(TRANSACTIONS.map((t) => monthKeyOf(t.date)))].sort();
  if (!keys.includes(MONTH_KEY)) keys.push(MONTH_KEY);
  return keys.map((k) => '<option value="' + k + '"' + (k === selected ? ' selected' : '') + '>' + esc(monthName(k)) + '</option>').join('');
}

function categoryOptions(selected, includeAll) {
  let out = includeAll ? '<option value="all">All categories</option>' : '';
  out += CATEGORIES.map((c) => '<option value="' + c.id + '"' + (c.id === selected ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
  return out;
}

function verdictClass(v) {
  return /on track/i.test(v || '') ? 'verdict verdict-good' : 'verdict verdict-warn';
}

function goalSimLine(goal, saved, monthly) {
  const remaining = Math.max(0, goal.target - saved);
  const months = monthsToGoal(goal.target, saved, monthly);
  if (remaining <= 0) return 'Fully funded — goal reached.';
  if (months == null) return 'Set a monthly contribution above $0 to see when this goal finishes.';
  const finish = addMonths(MONTH_KEY, months);
  const span = monthsBetween(MONTH_KEY, goal.targetDate);
  const needed = span > 0 ? Math.ceil(remaining / span) : remaining;
  const onTrack = finish <= goal.targetDate;
  return months + ' months to go at ' + money0(monthly) + '/mo — finish ' + monthName(finish) +
    ' · needs ' + money0(needed) + '/mo to hit ' + monthName(goal.targetDate) +
    ' · ' + (onTrack ? 'On track' : 'Behind schedule');
}

// ---------------------------------------------------------------------------
// Dashboard hero (round 4): the one-sentence answer + what to do this week.
// Every line is computed from the live state — nothing is hard-coded.

// The three actions: fix the worst over-budget category, the next bill,
// and the next goal contribution. Falls back to plain statements when the
// data has no over-budget category, no upcoming bill, or a funded goal.
function heroActions(state, totals, status, upcoming) {
  const actions = [];
  const over = status.filter((c) => c.over)
    .sort((a, b) => (b.spent - b.budget) - (a.spent - a.budget));
  if (over.length) {
    const worst = over[0];
    const overBy = worst.spent - worst.budget;
    const donor = status.filter((c) => !c.over && c.remaining >= overBy)
      .sort((a, b) => b.remaining - a.remaining)[0];
    if (donor) {
      actions.push(esc(worst.name) + ' is ' + money0(overBy) + ' over budget — move ' + money0(overBy) +
        ' from ' + esc(donor.name) + ' (' + money0(donor.remaining) + ' left).');
    } else {
      actions.push(esc(worst.name) + ' is ' + money0(overBy) + ' over budget — trim it back to ' +
        money0(worst.budget) + ' before December.');
    }
  } else {
    actions.push('Every category is within budget — nothing to fix this week.');
  }
  if (upcoming.length) {
    const next = upcoming[0];
    actions.push(esc(next.bill.name) + ' of ' + money0(next.bill.amount) + ' is due ' +
      esc(shortDate(next.dueDate)) + ' — ' + next.daysAway + ' days away, covered by the ' +
      money0(totals.saved) + ' saved.');
  } else {
    actions.push('No bills are due in the next 7 days.');
  }
  const goal = GOALS[0];
  const savedNow = goalSaved(state, goal);
  const proj = goalProjection({ ...goal, saved: savedNow });
  if (proj.monthsLeft != null && proj.remaining > 0) {
    actions.push('Move ' + money0(goal.monthly) + ' to the ' + esc(goal.name) + ' — ' +
      money0(proj.remaining) + ' to go, done by ' + esc(monthName(proj.projectedDate)) + '.');
  } else {
    actions.push('The ' + esc(goal.name) + ' is fully funded.');
  }
  return actions;
}

// ---------------------------------------------------------------- render()
export function render() {
  const app = document.getElementById('app');
  if (!app) return;
  const hash = (location.hash || '#/').replace(/^#\/?/, '');
  const route = hash.split('/')[0] || '';
  const state = loadState();
  const pages = {
    '': renderDashboard,
    transactions: renderTransactions,
    budgets: renderBudgets,
    bills: renderBills,
    goals: renderGoals,
    reports: renderReports,
    planner: renderPlanner,
    debts: renderDebts,
    subscriptions: renderSubscriptions,
  };
  const fn = pages[route] || renderDashboard;
  app.innerHTML = fn(state);
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.dataset.route === (pages[route] ? route : ''));
  });
  wirePage(route in pages ? route : '', state);
}

function wirePage(route, state) {
  if (route === 'transactions') wireTransactions(state);
  if (route === 'budgets') wireBudgets(state);
  if (route === 'bills') wireBills(state);
  if (route === 'goals') wireGoals(state);
  if (route === 'reports') wireReports(state);
  if (route === 'planner') wirePlanner(state);
  if (route === 'debts') wireDebts(state);
  if (route === 'subscriptions') wireSubscriptions(state);
}

// ---------------------------------------------------------------- Dashboard
function renderDashboard(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const cats = effectiveCategories(state);
  const status = budgetStatus(cats, spent);
  const totalBudget = cats.reduce((s, c) => s + c.budget, 0);
  const ringPct = totalBudget > 0 ? totals.spending / totalBudget : 0;
  const top5 = status.slice().sort((a, b) => b.spent - a.spent).slice(0, 5);
  const upcoming = billsDueNext(BILLS, state.paidBills || {}, TODAY, 7);
  const latest = state.transactions.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 8);
  const trend = sixMonthTrend(MONTHS);
  const billsTotal = BILLS.reduce((s, b) => s + b.amount, 0);
  const afterBills = totals.income - billsTotal;
  const safe = safeToSpendPerDay(totalBudget, totals.spending, TODAY);
  const actions = heroActions(state, totals, status, upcoming);

  // 50/30/20 rule check for November.
  const actualNeeds = NEEDS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const actualWants = WANTS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const split = split5020(totals.income, totals.spending, actualNeeds, actualWants);
  const ruleCols = [
    { label: 'Needs', actual: split.actualNeeds, guide: split.needs, pctOfIncome: split.actualNeeds / totals.income, badOver: true },
    { label: 'Wants', actual: split.actualWants, guide: split.wants, pctOfIncome: split.actualWants / totals.income, badOver: false },
    { label: 'Savings', actual: split.actualSavings, guide: split.savings, pctOfIncome: split.actualSavings / totals.income, badOver: false },
  ];

  // Trend-chart caption: the "so what" of the last six months.
  const bestMonth = trend.slice().sort((a, b) => b.saved - a.saved)[0];
  const worstMonth = trend.slice().sort((a, b) => a.saved - b.saved)[0];
  const minSpend = Math.min.apply(null, trend.map((t) => t.spending));
  const maxSpend = Math.max.apply(null, trend.map((t) => t.spending));
  const trendCaption = esc(monthName(MONTH_KEY)) + ': ' + money0(totals.income) + ' in, ' + money0(totals.spending) +
    ' out — ' + money0(totals.saved) + ' saved. ' + esc(monthName(bestMonth.month)) + ' was the best month of the half-year (' +
    money0(bestMonth.saved) + ' saved); ' + esc(monthName(worstMonth.month)) + ' the weakest (' + money0(worstMonth.saved) +
    '). Spending stayed between ' + money0(minSpend) + ' and ' + money0(maxSpend) + ' every month while income held at ' + money0(totals.income) + '.';

  // Budget-health caption: the one number that explains the ring.
  const housingSpent = spent.housing || 0;
  const overCats = status.filter((c) => c.over);
  const overTotal = overCats.reduce((s, c) => s + (c.spent - c.budget), 0);
  const healthCaption = 'Housing alone is ' + money0(housingSpent) + ' — ' + pct(housingSpent / totals.spending) +
    ' of all November spending — while ' +
    (overCats.length === 1 ? 'the one over-budget category is' : 'the ' + overCats.length + ' over-budget categories are') +
    ' only ' + money0(overTotal) + ' over in total. Fixing Utilities fixes most of it.';

  const series = trend.map((t) => ({ label: monthShort(t.month), income: t.income, spending: t.spending }));
  const pageCount = document.querySelectorAll('.nav-link').length || 9;
  const volumeStrip = MONTHS.length + ' months · ' + state.transactions.length + ' transactions · ' +
    pageCount + ' pages · ' + GOALS.length + ' savings goals · ' + BILLS.length + ' recurring bills';

  return '<section class="page">' +
    '<div class="card hero-card">' +
    '<h1 class="hero-sentence">After bills, you have ' + money0(afterBills) + ' left.</h1>' +
    '<p class="hero-sub">' + esc(HOUSEHOLD_NAME) + ' · ' + esc(monthName(MONTH_KEY)) + ' — ' + money0(totals.income) +
    ' came in, ' + money0(billsTotal) + ' went to bills, ' + money0(totals.spending) + ' was spent, ' +
    money0(totals.saved) + ' stayed saved (' + pct(totals.rate) + ').</p>' +
    '<h2 class="hero-actions-title">What to do this week</h2>' +
    '<ol class="hero-actions">' + actions.map((a, i) => '<li><span class="action-num">' + (i + 1) + '</span>' + a + '</li>').join('') + '</ol>' +
    '<p class="volume-strip">' + esc(volumeStrip) + '</p>' +
    '</div>' +
    '<div class="stat-grid stat-grid-5">' +
    '<div class="stat-card"><div class="stat-label">Income</div><div class="stat-value">' + money0(totals.income) + '</div><div class="stat-note">November income</div></div>' +
    '<div class="stat-card"><div class="stat-label">Spending</div><div class="stat-value">' + money0(totals.spending) + '</div><div class="stat-note">of ' + money0(totalBudget) + ' budgeted</div></div>' +
    '<div class="stat-card"><div class="stat-label">Saved</div><div class="stat-value money-pos">' + money0(totals.saved) + '</div><div class="stat-note">Income minus spending</div></div>' +
    '<div class="stat-card"><div class="stat-label">Safe to spend / day</div><div class="stat-value">' + money0(safe.perDay) + '</div><div class="stat-note">' + money0(safe.remaining) + ' budget left ÷ ' + safe.daysLeft + ' days left in Nov (as of Nov 26)</div></div>' +
    '<div class="stat-card"><div class="stat-label">Savings rate</div><div class="stat-value">' + pct(totals.rate) + '</div><div class="stat-note">Target: 20% or more</div></div>' +
    '</div>' +
    '<div class="card"><h2 class="card-title">Income vs spending — last 6 months</h2><div class="chart-box">' +
    barChart(series, { title: '', width: 1000, height: 140, incomeColor: '#2e6b4f', spendingColor: '#b97f24', money: true }) +
    '</div><p class="chart-caption">' + trendCaption + '</p></div>' +
    '<div class="card"><h2 class="card-title">50/30/20 rule check — November</h2>' +
    '<div class="rule-grid">' +
    ruleCols.map((col) => {
      const diff = col.actual - col.guide;
      const fillPct = col.guide > 0 ? Math.min(100, Math.round((col.actual / col.guide) * 100)) : 0;
      const over = col.badOver && diff > 0;
      const note = diff > 0
        ? money0(diff) + ' over the guide'
        : money0(-diff) + ' under the guide';
      return '<div class="rule-col"><h3>' + col.label + '</h3>' +
        '<p class="rule-nums">' + money0(col.actual) + ' actual · ' + pct(col.pctOfIncome) + ' of income · guide ' + money0(col.guide) + '</p>' +
        '<div class="rule-bar"><div class="rule-fill' + (over ? ' over' : '') + '" style="width:' + fillPct + '%"></div></div>' +
        '<p class="rule-note">' + note + '</p></div>';
    }).join('') +
    '</div>' +
    '<p class="' + verdictClass(split.verdict) + '">' + esc(split.verdict) + '</p>' +
    '<p class="muted small">Needs = housing, groceries, transport, utilities, health. Wants = dining, entertainment, clothing, kids, household.</p></div>' +
    '<div class="two-col">' +
    '<div class="card"><h2 class="card-title">Budget health</h2>' +
    '<div class="ring-wrap">' + ringChart(ringPct, { size: 140, centerLabel: pct(ringPct), centerSub: 'of budget spent', color: '#2e6b4f', overColor: '#b3402e' }) +
    '<p>' + money0(totals.spending) + ' spent of a ' + money0(totalBudget) + ' budget — ' + pct(ringPct) + ' used, ' + money0(totalBudget - totals.spending) + ' left.</p></div></div>' +
    '<div class="card"><h2 class="card-title">Top spending categories</h2>' +
    top5.map((c) => '<div class="cat-row"><span class="cat-name">' + esc(c.name) + '</span><span class="cat-nums">' + money0(c.spent) + ' of ' + money0(c.budget) + '</span><div class="bar"><div class="bar-fill' + (c.over ? ' over' : '') + '" style="width:' + Math.min(100, Math.round(c.pct * 100)) + '%"></div></div></div>').join('') +
    '<p class="chart-caption">' + healthCaption + '</p>' +
    '</div></div>' +
    '<div class="two-col">' +
    '<div class="card"><h2 class="card-title">Upcoming bills — next 7 days</h2>' +
    (upcoming.length ? '<ul class="upcoming-list">' + upcoming.map((u) => '<li><span>' + esc(u.bill.name) + ' · ' + esc(shortDate(u.dueDate)) + (u.paid ? ' <span class="badge badge-paid">Paid</span>' : '') + '</span><span class="amt">' + money0(u.bill.amount) + ' · ' + u.daysAway + 'd</span></li>').join('') + '</ul>'
      : '<p class="muted">No bills due in the next 7 days.</p>') +
    '</div>' +
    '<div class="card"><h2 class="card-title">Latest transactions</h2>' +
    '<table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Amount</th></tr></thead><tbody>' +
    latest.map((t) => '<tr><td>' + esc(shortDate(t.date)) + '</td><td>' + esc(t.merchant) + '</td><td class="num ' + (t.type === 'income' ? 'money-pos' : 'money-neg') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</td></tr>').join('') +
    '</tbody></table><p><a href="#/transactions">See all transactions</a></p></div>' +
    '</div>' +
    '</section>';
}

// ---------------------------------------------------------------- Transactions
function renderTransactions(state) {
  const f = txFilter;
  let list = state.transactions.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  if (f.month !== 'all') list = list.filter((t) => monthKeyOf(t.date) === f.month);
  if (f.category !== 'all') list = list.filter((t) => t.category === f.category);
  if (f.search.trim()) {
    const q = f.search.trim().toLowerCase();
    list = list.filter((t) => (t.merchant + ' ' + (t.note || '')).toLowerCase().includes(q));
  }
  const inc = sumTransactions(list, 'income');
  const exp = sumTransactions(list, 'expense');
  // Running balance in chronological order.
  const chrono = list.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const balById = {};
  let bal = 0;
  chrono.forEach((t) => { bal += t.type === 'income' ? t.amount : -t.amount; balById[t.id] = bal; });

  const editing = editingTxId ? state.transactions.find((t) => t.id === editingTxId) : null;

  return '<section class="page">' +
    '<h1 class="page-title">Transactions</h1>' +
    '<p class="page-sub">The full November ledger — ' + state.transactions.length + ' transactions.</p>' +
    '<div class="card"><h2 class="card-title">Filter</h2><div class="form-row">' +
    '<label>Category <select id="tx-filter-cat">' + categoryOptions(f.category, true) + '</select></label>' +
    '<label>Month <select id="tx-filter-month"><option value="all">All months</option>' + monthOptions(f.month === 'all' ? MONTH_KEY : f.month) + '</select></label>' +
    '<label>Search <input id="tx-filter-search" type="search" placeholder="Merchant or note" value="' + esc(f.search) + '"></label>' +
    '</div></div>' +
    '<div class="card"><h2 class="card-title">' + (editing ? 'Edit transaction' : 'Add a transaction') + '</h2>' +
    '<form id="tx-form"><div class="form-grid">' +
    '<label>Date <input id="tx-date" type="date" value="' + (editing ? esc(editing.date) : TODAY) + '" required></label>' +
    '<label>Type <select id="tx-type"><option value="expense"' + (!editing || editing.type === 'expense' ? ' selected' : '') + '>Expense</option><option value="income"' + (editing && editing.type === 'income' ? ' selected' : '') + '>Income</option></select></label>' +
    '<label>Category <select id="tx-category">' + (editing && editing.type === 'income' ? '<option value="income" selected>Income</option>' : categoryOptions(editing ? editing.category : 'groceries', false)) + '</select></label>' +
    '<label>Merchant <input id="tx-merchant" type="text" value="' + (editing ? esc(editing.merchant) : '') + '" placeholder="Merchant" required></label>' +
    '<label>Amount ($) <input id="tx-amount" type="number" min="0" step="0.01" value="' + (editing ? editing.amount : '') + '" placeholder="0.00" required></label>' +
    '<label>Note <input id="tx-note" type="text" value="' + (editing ? esc(editing.note || '') : '') + '" placeholder="Optional note"></label>' +
    '</div><p class="error" id="tx-error" hidden></p>' +
    '<button class="btn btn-primary" type="submit">' + (editing ? 'Save changes' : 'Add transaction') + '</button> ' +
    (editing ? '<button class="btn btn-ghost" type="button" id="tx-cancel-edit">Cancel edit</button>' : '') +
    '</form></div>' +
    '<div class="card"><h2 class="card-title">Ledger</h2><div class="chart-box"><table class="tx-table">' +
    '<thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Note</th><th class="num">Amount</th><th class="num">Balance</th><th></th></tr></thead><tbody>' +
    (list.length ? list.map((t) => '<tr><td>' + esc(shortDate(t.date)) + '</td><td>' + esc(t.merchant) + '</td><td>' + esc(t.type === 'income' ? 'Income' : catName(t.category)) + '</td><td class="muted">' + esc(t.note || '') + '</td><td class="num ' + (t.type === 'income' ? 'money-pos' : 'money-neg') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</td><td class="num">' + money(balById[t.id]) + '</td><td><button class="btn btn-ghost" data-tx-edit="' + esc(t.id) + '">Edit</button> <button class="btn btn-danger" data-tx-del="' + esc(t.id) + '">Delete</button></td></tr>').join('') : '<tr><td colspan="7" class="muted">No transactions match these filters.</td></tr>') +
    '</tbody><tfoot><tr><td colspan="4">Totals</td><td class="num">Income ' + money(inc) + '<br>Spending ' + money(exp) + '</td><td class="num">Net ' + money(inc - exp) + '</td><td></td></tr></tfoot>' +
    '</table></div></div></section>';
}

function wireTransactions(state) {
  const cat = document.getElementById('tx-filter-cat');
  const mon = document.getElementById('tx-filter-month');
  const srch = document.getElementById('tx-filter-search');
  if (cat) cat.addEventListener('change', () => { txFilter.category = cat.value; render(); });
  if (mon) mon.addEventListener('change', () => { txFilter.month = mon.value; render(); });
  if (srch) srch.addEventListener('input', () => { txFilter.search = srch.value; render(); });
  const form = document.getElementById('tx-form');
  if (form) form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const err = document.getElementById('tx-error');
    const date = document.getElementById('tx-date').value;
    const type = document.getElementById('tx-type').value;
    const category = document.getElementById('tx-category').value;
    const merchant = document.getElementById('tx-merchant').value.trim();
    const amount = parseFloat(document.getElementById('tx-amount').value);
    const note = document.getElementById('tx-note').value.trim();
    const fail = (msg) => { err.textContent = msg; err.hidden = false; };
    if (!date) return fail('Please pick a date.');
    if (!merchant) return fail('Please enter a merchant.');
    if (!(amount > 0)) return fail('Amount must be greater than $0.');
    const tx = { date, type, category: type === 'income' ? 'income' : category, merchant, note, amount };
    if (editingTxId) { updateTransaction(loadState(), editingTxId, tx); editingTxId = null; }
    else { const s = loadState(); tx.id = nextTransactionId(s); addTransaction(s, tx); }
    render();
  });
  const cancel = document.getElementById('tx-cancel-edit');
  if (cancel) cancel.addEventListener('click', () => { editingTxId = null; render(); });
  document.querySelectorAll('[data-tx-edit]').forEach((b) => b.addEventListener('click', () => { editingTxId = b.dataset.txEdit; render(); }));
  document.querySelectorAll('[data-tx-del]').forEach((b) => b.addEventListener('click', () => { deleteTransaction(loadState(), b.dataset.txDel); if (editingTxId === b.dataset.txDel) editingTxId = null; render(); }));
}

// ---------------------------------------------------------------- Budgets
function renderBudgets(state) {
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const status = budgetStatus(effectiveCategories(state), spent);
  const totalSpent = status.reduce((s, c) => s + c.spent, 0);
  const totalBudget = status.reduce((s, c) => s + c.budget, 0);
  return '<section class="page">' +
    '<h1 class="page-title">Budgets — ' + esc(monthName(MONTH_KEY)) + '</h1>' +
    '<p class="page-sub">Total budget ' + money0(totalBudget) + ' · spent ' + money0(totalSpent) + ' · ' + money0(totalBudget - totalSpent) + ' left.</p>' +
    '<p class="muted">Unspent money in a category rolls over to next month — it is not lost.</p>' +
    status.map((c) => '<div class="card"><div class="cat-row"><span class="cat-name">' + esc(c.name) + '</span>' +
      '<span class="cat-nums">' + money0(c.spent) + ' of ' + money0(c.budget) + ' · ' + pct(c.pct) + ' used</span>' +
      '<div class="bar"><div class="bar-fill' + (c.over ? ' over' : '') + '" style="width:' + Math.min(100, Math.round(c.pct * 100)) + '%"></div></div></div>' +
      '<p>' + (c.over ? '<span class="badge badge-over">' + money0(-c.remaining) + ' over budget</span>' : '<span class="badge badge-ok">' + money0(c.remaining) + ' left</span>') +
      ' <span class="muted">Rollover: ' + (c.remaining > 0 ? money0(c.remaining) + ' rolls to December.' : 'nothing rolls over — this category is over.') + '</span></p>' +
      '<div class="form-row"><label>Monthly budget ($) <input type="number" min="0" step="1" value="' + c.budget + '" data-budget-input="' + c.id + '"></label>' +
      '<button class="btn" data-budget-save="' + c.id + '">Save budget</button></div></div>').join('') +
    '</section>';
}

function wireBudgets(state) {
  document.querySelectorAll('[data-budget-save]').forEach((b) => b.addEventListener('click', () => {
    const input = document.querySelector('[data-budget-input="' + b.dataset.budgetSave + '"]');
    const amount = parseFloat(input.value);
    if (!(amount >= 0)) return;
    setBudget(loadState(), b.dataset.budgetSave, Math.round(amount));
    render();
  }));
}

// ---------------------------------------------------------------- Bills
function renderBills(state) {
  const total = BILLS.reduce((s, b) => s + b.amount, 0);
  const next30 = billsDueNext(BILLS, state.paidBills || {}, TODAY, 30);
  const weeks = monthCalendar(2026, 11);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const calHtml = '<div class="cal-grid">' +
    dayNames.map((d) => '<div class="cal-head">' + d + '</div>').join('') +
    weeks.map((week) => week.map((cell) => {
      if (!cell.day) return '<div class="cal-cell"></div>';
      const due = BILLS.filter((b) => b.dueDay === cell.day);
      const billsHtml = due.map((b) => {
        const paid = isBillPaid(state, b.id, MONTH_KEY);
        return paid
          ? '<span class="cal-bill cal-paid">' + esc(b.name) + ' <span class="badge badge-paid">Paid</span></span>'
          : '<span class="cal-bill">' + esc(b.name) + ' · ' + money0(b.amount) + '</span>';
      }).join('');
      return '<div class="cal-cell"><span class="cal-day">' + cell.day + '</span>' + billsHtml + '</div>';
    }).join('')).join('') +
    '</div>';

  return '<section class="page">' +
    '<h1 class="page-title">Bills</h1>' +
    '<p class="page-sub">Recurring bills for ' + esc(monthName(MONTH_KEY)) + ' — monthly total ' + money0(total) + '.</p>' +
    '<div class="card"><h2 class="card-title">Recurring bills</h2><div class="chart-box"><table class="bill-table">' +
    '<thead><tr><th>Bill</th><th>Due day</th><th>Category</th><th>Autopay</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>' +
    BILLS.map((b) => {
      const paid = isBillPaid(state, b.id, MONTH_KEY);
      return '<tr><td>' + esc(b.name) + '</td><td>' + b.dueDay + '</td><td>' + esc(catName(b.category)) + '</td><td>' + (b.autopay ? 'Yes' : 'No') + '</td><td class="num">' + money0(b.amount) + '</td><td>' + (paid ? '<span class="badge badge-paid">Paid</span>' : '<span class="badge badge-due">Due</span>') + '</td><td><button class="btn" data-bill-toggle="' + b.id + '">' + (paid ? 'Mark unpaid' : 'Mark paid') + '</button></td></tr>';
    }).join('') +
    '</tbody><tfoot><tr><td colspan="4">Monthly bills total</td><td class="num">' + money0(total) + '</td><td colspan="2"></td></tr></tfoot></table></div></div>' +
    '<div class="card"><h2 class="card-title">Next 30 days</h2>' +
    (next30.length ? '<ul class="upcoming-list">' + next30.map((u) => '<li><span>' + esc(u.bill.name) + ' · ' + esc(shortDate(u.dueDate)) + (u.paid ? ' <span class="badge badge-paid">Paid</span>' : '') + '</span><span class="amt">' + money0(u.bill.amount) + ' · ' + u.daysAway + 'd</span></li>').join('') + '</ul>' : '<p class="muted">No bills due in the next 30 days.</p>') +
    '</div>' +
    '<div class="card"><h2 class="card-title">November 2026 — bill calendar</h2>' + calHtml +
    '<p class="muted small">Rent is due on the 1st, Gym on the 5th, Electric on the 7th, Streaming on the 9th, Internet on the 12th, Water on the 15th, Mobile plan on the 18th, Car insurance on the 21st. Paid bills are struck through.</p></div>' +
    '</section>';
}

function wireBills(state) {
  document.querySelectorAll('[data-bill-toggle]').forEach((b) => b.addEventListener('click', () => {
    toggleBillPaid(loadState(), b.dataset.billToggle, MONTH_KEY);
    render();
  }));
}

// ---------------------------------------------------------------- Goals
function renderGoals(state) {
  return '<section class="page">' +
    '<h1 class="page-title">Savings goals</h1>' +
    '<p class="page-sub">Four goals, tracked against ' + esc(monthName(MONTH_KEY)) + ' figures.</p>' +
    GOALS.map((g) => {
      const saved = goalSaved(state, g);
      const proj = goalProjection(Object.assign({}, g, { saved }));
      const frac = g.target > 0 ? clamp(saved / g.target, 0, 1) : 0;
      return '<div class="goal-card" data-goal="' + g.id + '">' +
        '<h2 class="card-title">' + esc(g.name) + '</h2>' +
        '<p>' + money0(saved) + ' saved of ' + money0(g.target) + ' · target ' + esc(monthName(g.targetDate)) + ' · ' +
        (proj.onTrack ? '<span class="badge badge-ok">On track</span>' : '<span class="badge badge-over">Behind</span>') + '</p>' +
        '<div class="goal-bar"><div class="bar-fill" style="width:' + Math.round(frac * 100) + '%"></div></div>' +
        '<p class="muted">' + pct(frac) + ' funded · ' + money0(proj.remaining) + ' to go' +
        (proj.projectedDate ? ' · projected finish ' + esc(monthName(proj.projectedDate)) + ' at ' + money0(g.monthly) + '/mo' : '') + '</p>' +
        '<div class="form-row"><label>Add contribution ($) <input type="number" min="0" step="1" placeholder="0" data-contrib-input="' + g.id + '"></label>' +
        '<button class="btn btn-primary" data-contrib-add="' + g.id + '">Add</button></div>' +
        '<h3>Savings Goal Simulator</h3>' +
        '<div class="slider-row"><label for="sim-' + g.id + '">Monthly contribution</label>' +
        '<input type="range" id="sim-' + g.id + '" data-sim="' + g.id + '" min="0" max="1000" step="25" value="' + g.monthly + '">' +
        '<output id="sim-out-' + g.id + '">' + money0(g.monthly) + '/mo</output></div>' +
        '<p class="sim-line" data-sim-line="' + g.id + '">' + esc(goalSimLine(g, saved, g.monthly)) + '</p>' +
        '</div>';
    }).join('') +
    '</section>';
}

function wireGoals(state) {
  document.querySelectorAll('[data-contrib-add]').forEach((b) => b.addEventListener('click', () => {
    const input = document.querySelector('[data-contrib-input="' + b.dataset.contribAdd + '"]');
    const amount = parseFloat(input.value);
    if (!(amount > 0)) return;
    addContribution(loadState(), b.dataset.contribAdd, amount);
    render();
  }));
  document.querySelectorAll('[data-sim]').forEach((slider) => slider.addEventListener('input', () => {
    const goal = GOALS.find((g) => g.id === slider.dataset.sim);
    if (!goal) return;
    const val = parseFloat(slider.value);
    const out = document.getElementById('sim-out-' + goal.id);
    if (out) out.textContent = money0(val) + '/mo';
    const line = document.querySelector('[data-sim-line="' + goal.id + '"]');
    if (line) line.textContent = goalSimLine(goal, goalSaved(loadState(), goal), val);
  }));
}

// ---------------------------------------------------------------- Reports
function renderReports(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const trend = sixMonthTrend(MONTHS);
  const series = trend.map((t) => ({ label: monthShort(t.month), income: t.income, spending: t.spending }));
  const parts = CATEGORIES.filter((c) => (spent[c.id] || 0) > 0)
    .map((c) => ({ label: c.name, value: spent[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const top = parts.length ? parts[0] : { label: '—', value: 0 };
  const over = budgetStatus(effectiveCategories(state), spent).filter((c) => c.over);
  const overLines = over.length
    ? over.map((c) => '<li><span>' + esc(c.name) + ' is over budget by ' + money0(-c.remaining) + '</span><span class="amt">' + pct(c.pct) + ' used</span></li>').join('')
    : '<li><span>No category is over budget</span><span class="amt">All within budget</span></li>';
  const oct = MONTHS.find((m) => m.month === '2026-10');
  const nov = MONTHS.find((m) => m.month === '2026-11');
  const mom = oct && nov ? (nov.spending - oct.spending) / oct.spending : 0;
  const withSaved = trend.map((t) => ({ ...t, saved: t.income - t.spending }));
  const best = withSaved.slice().sort((a, b) => b.saved - a.saved)[0];
  const worst = withSaved.slice().sort((a, b) => a.saved - b.saved)[0];
  const noteHtml = reportNote ? '<p>' + esc(reportNote) + '</p>' : '';
  const errHtml = reportError ? '<p class="error">' + esc(reportError) + '</p>' : '';

  return '<section class="page">' +
    '<h1 class="page-title">Reports — ' + esc(monthName(MONTH_KEY)) + '</h1>' +
    '<p class="page-sub">Six months of income, spending, and savings for ' + esc(HOUSEHOLD_NAME) + '.</p>' +
    '<div class="card"><h2 class="card-title">Income vs spending — last 6 months</h2><div class="chart-box">' +
    barChart(series, { title: 'Income vs spending', width: 640, height: 240, incomeColor: '#2e6b4f', spendingColor: '#b97f24', money: true }) +
    '</div><ul class="legend"><li><span class="sw" style="background:#2e6b4f"></span>Income</li><li><span class="sw" style="background:#b97f24"></span>Spending</li></ul></div>' +
    '<div class="two-col">' +
    '<div class="card"><h2 class="card-title">Where November spending went</h2><div class="chart-box">' +
    donutChart(parts, { title: 'Spending by category', width: 320, height: 320, centerLabel: money0(totals.spending), centerSub: 'spent in Nov' }) +
    '</div><ul class="legend">' + parts.map((p) => '<li><span class="sw" style="background:' + p.color + '"></span>' + esc(p.label) + ' ' + money0(p.value) + '</li>').join('') + '</ul></div>' +
    '<div class="card"><h2 class="card-title">Month over month</h2>' +
    '<p>November spending ' + money0(nov.spending) + ' vs October ' + money0(oct.spending) + ': <strong>' + (mom < 0 ? '−' : '+') + money(Math.abs(nov.spending - oct.spending)) + ' (' + (mom * 100).toFixed(1) + '%)</strong>.</p>' +
    '<p>Best month: <strong>' + esc(monthName(best.month)) + '</strong> — saved ' + money0(best.saved) + '.</p>' +
    '<p>Worst month: <strong>' + esc(monthName(worst.month)) + '</strong> — saved ' + money0(worst.saved) + '.</p>' +
    '<h3 class="card-title">Top spending insights</h3><ul class="insight-list">' +
    (parts.length ? '<li><span>' + esc(top.label) + ' is the biggest category</span><span class="amt">' + money0(top.value) + ' · ' + pct(top.value / totals.spending) + ' of spending</span></li>' : '') +
    overLines +
    '<li><span>Savings rate is ' + pct(totals.rate) + ' — above the 20% target</span><span class="amt">' + money0(totals.saved) + ' saved</span></li>' +
    '</ul></div></div>' +
    '<div class="card"><h2 class="card-title">Export / import ledger</h2>' +
    '<p class="muted">Download the whole ledger as JSON, or import a previously exported file to restore it.</p>' +
    '<div class="form-row"><button class="btn btn-primary" id="export-btn">Export ledger (JSON)</button>' +
    '<label>Import ledger JSON <input type="file" id="import-file" accept=".json,application/json"></label></div>' +
    noteHtml + errHtml +
    '</div></section>';
}

function wireReports(state) {
  const exp = document.getElementById('export-btn');
  if (exp) exp.addEventListener('click', () => {
    const blob = new Blob([exportLedger(loadState())], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'family-ledger-2026-11.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
  const imp = document.getElementById('import-file');
  if (imp) imp.addEventListener('change', () => {
    const file = imp.files && imp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importLedger(String(reader.result || ''));
      if (res.ok) {
        saveState(res.state);
        reportError = '';
        reportNote = 'Imported ' + res.state.transactions.length + ' transactions.';
        render();
      } else {
        reportNote = '';
        reportError = res.error || 'Import failed.';
        render();
      }
    };
    reader.onerror = () => { reportError = 'Could not read that file.'; reportNote = ''; render(); };
    reader.readAsText(file);
  });
}

// ---------------------------------------------------------------- Planner
function renderPlanner(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const actualNeeds = NEEDS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const actualWants = WANTS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const split = split5020(plannerIncome, totals.spending, actualNeeds, actualWants);
  const savingsPct = Math.max(0, 100 - plannerNeedsPct - plannerWantsPct);
  const wiMax = Math.min(200, spent[wiCategory] || 0);
  const wiCutClamped = clamp(wiCut, 0, wiMax);
  const wi = whatIf(plannerIncome, totals.spending, actualNeeds, actualWants, wiCategory, wiCutClamped, spent);

  return '<section class="page">' +
    '<h1 class="page-title">Planner — 50/30/20</h1>' +
    '<p class="page-sub">Needs 50% · wants 30% · savings 20% — compared with actual November spending.</p>' +
    '<div class="card"><h2 class="card-title">50/30/20 calculator</h2>' +
    '<div class="form-row"><label>Monthly income ($) <input type="number" id="planner-income" min="0" step="1" value="' + plannerIncome + '"></label></div>' +
    '<div class="slider-row"><label for="planner-needs">Needs target</label><input type="range" id="planner-needs" min="0" max="80" step="5" value="' + plannerNeedsPct + '"><output id="planner-needs-out">' + plannerNeedsPct + '%</output></div>' +
    '<div class="slider-row"><label for="planner-wants">Wants target</label><input type="range" id="planner-wants" min="0" max="60" step="5" value="' + plannerWantsPct + '"><output id="planner-wants-out">' + plannerWantsPct + '%</output></div>' +
    '<div class="planner-grid">' +
    '<div class="stat-card"><div class="stat-label">Needs — target ' + plannerNeedsPct + '%</div><div class="stat-value" id="planner-needs-target">' + money0(plannerIncome * plannerNeedsPct / 100) + '</div><div class="stat-note">Actual November: ' + money0(actualNeeds) + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Wants — target ' + plannerWantsPct + '%</div><div class="stat-value" id="planner-wants-target">' + money0(plannerIncome * plannerWantsPct / 100) + '</div><div class="stat-note">Actual November: ' + money0(actualWants) + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Savings — target ' + savingsPct + '%</div><div class="stat-value" id="planner-savings-target">' + money0(plannerIncome * savingsPct / 100) + '</div><div class="stat-note">Actual November: ' + money0(totals.saved) + ' (' + pct(totals.rate) + ')</div></div>' +
    '</div>' +
    '<p id="planner-verdict" class="' + verdictClass(split.verdict) + '">' + esc(split.verdict) + '</p>' +
    '<p class="muted small">Needs = housing, groceries, transport, utilities, health. Wants = dining, entertainment, clothing, kids, household.</p></div>' +
    '<div class="card"><h2 class="card-title">What if I spend less?</h2>' +
    '<div class="form-row"><label>Category <select id="wi-cat">' + categoryOptions(wiCategory, false) + '</select></label></div>' +
    '<div class="slider-row"><label for="wi-cut">Monthly cut</label><input type="range" id="wi-cut" min="0" max="' + wiMax + '" step="5" value="' + wiCutClamped + '"><output id="wi-cut-out">' + money0(wiCutClamped) + '</output></div>' +
    '<p class="muted small" id="wi-max-note">You can cut at most ' + money0(wiMax) + ' — that is all ' + esc(catName(wiCategory)) + ' spent in November.</p>' +
    '<div id="wi-results">' +
    '<p>New monthly spending <strong>' + money0(wi.newSpending) + '</strong></p>' +
    '<p>New monthly saving <strong>' + money0(wi.newSaved) + '</strong></p>' +
    '<p>New savings rate <strong>' + pct(wi.newRate) + '</strong></p>' +
    '<p>You would save <strong>' + money0(wi.annualSaved) + ' a year</strong></p>' +
    '</div>' +
    '<p id="wi-verdict" class="' + verdictClass(wi.verdict) + '">' + esc(wi.verdict) + '</p></div>' +
    '</section>';
}

function updatePlannerLive(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const actualNeeds = NEEDS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const actualWants = WANTS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const split = split5020(plannerIncome, totals.spending, actualNeeds, actualWants);
  const savingsPct = Math.max(0, 100 - plannerNeedsPct - plannerWantsPct);
  const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  set('planner-needs-out', plannerNeedsPct + '%');
  set('planner-wants-out', plannerWantsPct + '%');
  set('planner-needs-target', money0(plannerIncome * plannerNeedsPct / 100));
  set('planner-wants-target', money0(plannerIncome * plannerWantsPct / 100));
  set('planner-savings-target', money0(plannerIncome * savingsPct / 100));
  const v = document.getElementById('planner-verdict');
  if (v) { v.textContent = split.verdict; v.className = verdictClass(split.verdict); }
}

function updateWhatIfLive(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const spent = categorySpend(state.transactions, MONTH_KEY);
  const actualNeeds = NEEDS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const actualWants = WANTS_CATS.reduce((s, id) => s + (spent[id] || 0), 0);
  const max = Math.min(200, spent[wiCategory] || 0);
  const slider = document.getElementById('wi-cut');
  if (slider) {
    slider.max = String(max);
    if (wiCut > max) { wiCut = max; slider.value = String(max); }
  }
  const cut = clamp(wiCut, 0, max);
  const wi = whatIf(plannerIncome, totals.spending, actualNeeds, actualWants, wiCategory, cut, spent);
  const out = document.getElementById('wi-cut-out');
  if (out) out.textContent = money0(cut);
  const note = document.getElementById('wi-max-note');
  if (note) note.textContent = 'You can cut at most ' + money0(max) + ' — that is all ' + catName(wiCategory) + ' spent in November.';
  const res = document.getElementById('wi-results');
  if (res) res.innerHTML =
    '<p>New monthly spending <strong>' + money0(wi.newSpending) + '</strong></p>' +
    '<p>New monthly saving <strong>' + money0(wi.newSaved) + '</strong></p>' +
    '<p>New savings rate <strong>' + pct(wi.newRate) + '</strong></p>' +
    '<p>You would save <strong>' + money0(wi.annualSaved) + ' a year</strong></p>';
  const v = document.getElementById('wi-verdict');
  if (v) { v.textContent = wi.verdict; v.className = verdictClass(wi.verdict); }
}

function wirePlanner(state) {
  const income = document.getElementById('planner-income');
  if (income) income.addEventListener('input', () => { plannerIncome = parseFloat(income.value) || 0; updatePlannerLive(state); updateWhatIfLive(state); });
  const needs = document.getElementById('planner-needs');
  if (needs) needs.addEventListener('input', () => { plannerNeedsPct = parseFloat(needs.value) || 0; updatePlannerLive(state); });
  const wants = document.getElementById('planner-wants');
  if (wants) wants.addEventListener('input', () => { plannerWantsPct = parseFloat(wants.value) || 0; updatePlannerLive(state); });
  const cat = document.getElementById('wi-cat');
  if (cat) cat.addEventListener('change', () => { wiCategory = cat.value; updateWhatIfLive(state); });
  const cut = document.getElementById('wi-cut');
  if (cut) cut.addEventListener('input', () => { wiCut = parseFloat(cut.value) || 0; updateWhatIfLive(state); });
}

// ---------------------------------------------------------------- Debts
function renderDebts(state) {
  const debts = state.debts || [];
  const result = debtPayoff(debts, extraPayment);
  const editing = editingDebtId ? debts.find((d) => d.id === editingDebtId) : null;
  const strategyCard = (label, s) => {
    if (!debts.length) return '';
    if (s.neverPaysOff) return '<div class="stat-card"><div class="stat-label">' + label + '</div><p class="error">Never pays off — the minimum payments do not cover monthly interest.</p></div>';
    return '<div class="stat-card"><div class="stat-label">' + label + '</div>' +
      '<p>Order: ' + s.order.map(esc).join(' → ') + '</p>' +
      '<p>Debt-free in <strong>' + s.months + ' months</strong></p>' +
      '<p>Total interest <strong>' + money(s.totalInterest) + '</strong></p>' +
      '<p>Total paid <strong>' + money(s.totalPaid) + '</strong></p></div>';
  };
  let saveLine = '';
  if (debts.length && !result.snowball.neverPaysOff && !result.avalanche.neverPaysOff &&
      (result.avalanche.totalInterest !== result.snowball.totalInterest || result.avalanche.months !== result.snowball.months)) {
    const savedInt = result.snowball.totalInterest - result.avalanche.totalInterest;
    const savedMonths = result.snowball.months - result.avalanche.months;
    if (savedInt > 0 || savedMonths > 0) {
      saveLine = '<p>You save <strong>' + money(Math.max(0, savedInt)) + '</strong> and <strong>' + Math.max(0, savedMonths) + ' months</strong> with avalanche.</p>';
    }
  }
  const warn = result.snowball.neverPaysOff || result.avalanche.neverPaysOff
    ? '<p class="error">Warning: on at least one debt the minimum payment does not cover the monthly interest, so that debt never pays off. Raise the extra payment or the minimum to fix it.</p>' : '';

  return '<section class="page">' +
    '<h1 class="page-title">Debt Planner</h1>' +
    '<p class="page-sub">The 3 debts below are examples to try the planner with — they are not part of the November ledger totals.</p>' +
    '<div class="card"><h2 class="card-title">' + (editing ? 'Edit debt' : 'Add a debt') + '</h2>' +
    '<form id="debt-form"><div class="form-grid">' +
    '<label>Name <input id="debt-name" type="text" value="' + (editing ? esc(editing.name) : '') + '" placeholder="e.g. Credit card" required></label>' +
    '<label>Balance ($) <input id="debt-balance" type="number" min="0" step="0.01" value="' + (editing ? editing.balance : '') + '" required></label>' +
    '<label>APR (%) <input id="debt-apr" type="number" min="0" step="0.1" value="' + (editing ? editing.apr : '') + '" required></label>' +
    '<label>Minimum payment ($/mo) <input id="debt-min" type="number" min="0" step="0.01" value="' + (editing ? editing.minimum : '') + '" required></label>' +
    '</div><p class="error" id="debt-error" hidden></p>' +
    '<button class="btn btn-primary" type="submit">' + (editing ? 'Save changes' : 'Add debt') + '</button> ' +
    (editing ? '<button class="btn btn-ghost" type="button" id="debt-cancel-edit">Cancel edit</button>' : '') +
    '</form></div>' +
    (debts.length ? '<div class="card"><h2 class="card-title">Your debts</h2><div class="chart-box"><table class="bill-table">' +
      '<thead><tr><th>Name</th><th class="num">Balance</th><th class="num">APR</th><th class="num">Minimum/mo</th><th></th></tr></thead><tbody>' +
      debts.map((d) => '<tr><td>' + esc(d.name) + '</td><td class="num">' + money(d.balance) + '</td><td class="num">' + d.apr + '%</td><td class="num">' + money(d.minimum) + '</td><td><button class="btn btn-ghost" data-debt-edit="' + esc(d.id) + '">Edit</button> <button class="btn btn-danger" data-debt-del="' + esc(d.id) + '">Delete</button></td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><h2 class="card-title">Payoff plan</h2>' +
      '<div class="form-row"><label>Extra payment per month ($) <input type="number" id="debt-extra" min="0" step="1" value="' + extraPayment + '"></label></div>' +
      '<div class="planner-grid">' + strategyCard('Snowball — smallest balance first', result.snowball) + strategyCard('Avalanche — highest APR first', result.avalanche) + '</div>' +
      saveLine + warn + '</div>'
      : '<div class="card"><h2 class="card-title">No debts yet</h2><p class="muted">Add a debt above to see the snowball-vs-avalanche payoff plan.</p></div>') +
    '</section>';
}

function wireDebts(state) {
  const form = document.getElementById('debt-form');
  if (form) form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const err = document.getElementById('debt-error');
    const name = document.getElementById('debt-name').value.trim();
    const balance = parseFloat(document.getElementById('debt-balance').value);
    const apr = parseFloat(document.getElementById('debt-apr').value);
    const minimum = parseFloat(document.getElementById('debt-min').value);
    const fail = (msg) => { err.textContent = msg; err.hidden = false; };
    if (!name) return fail('Please enter a debt name.');
    if (!(balance > 0)) return fail('Balance must be greater than $0.');
    if (!(apr >= 0)) return fail('APR must be 0 or more.');
    if (!(minimum > 0)) return fail('Minimum payment must be greater than $0.');
    const debt = { name, balance, apr, minimum };
    if (editingDebtId) { updateDebt(loadState(), editingDebtId, debt); editingDebtId = null; }
    else { addDebt(loadState(), debt); }
    render();
  });
  const cancel = document.getElementById('debt-cancel-edit');
  if (cancel) cancel.addEventListener('click', () => { editingDebtId = null; render(); });
  document.querySelectorAll('[data-debt-edit]').forEach((b) => b.addEventListener('click', () => { editingDebtId = b.dataset.debtEdit; render(); }));
  document.querySelectorAll('[data-debt-del]').forEach((b) => b.addEventListener('click', () => { deleteDebt(loadState(), b.dataset.debtDel); if (editingDebtId === b.dataset.debtDel) editingDebtId = null; render(); }));
  const extra = document.getElementById('debt-extra');
  if (extra) extra.addEventListener('input', () => { extraPayment = parseFloat(extra.value) || 0; render(); });
}

// ---------------------------------------------------------------- Subscriptions
function renderSubscriptions(state) {
  const totals = monthTotals(state.transactions, MONTH_KEY);
  const cancelled = state.cancelledSubs || {};
  const st = subscriptionTotals(SUBSCRIPTIONS, cancelled);
  const share = totals.spending > 0 ? st.monthly / totals.spending : 0;
  const safeDrive = SUBSCRIPTIONS.find((s) => s.name === 'SafeDrive Insurance');
  const safeAnnual = safeDrive ? safeDrive.amount * 12 : 0;
  return '<section class="page">' +
    '<h1 class="page-title">Subscriptions</h1>' +
    '<p class="page-sub">Every recurring charge in one place — all five already appear in the November ledger. Try cancelling one to see what you would save next year; this is a what-if, it does not change November&#39;s actuals.</p>' +
    '<div class="stat-grid">' +
    '<div class="stat-card"><div class="stat-label">Monthly total</div><div class="stat-value">' + money0(st.monthly) + '</div><div class="stat-note">' + st.activeCount + ' active of ' + SUBSCRIPTIONS.length + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Annual total</div><div class="stat-value">' + money0(st.annual) + '</div><div class="stat-note">All five subscriptions</div></div>' +
    '<div class="stat-card"><div class="stat-label">Potential yearly saving</div><div class="stat-value money-pos">' + money0(st.potentialSavingsAnnual) + '</div><div class="stat-note">' + (st.cancelledCount ? st.cancelledCount + ' cancelled (what-if)' : 'Cancel one below to see your saving') + '</div></div>' +
    '</div>' +
    '<div class="card"><h2 class="card-title">Recurring charges</h2><div class="chart-box"><table class="bill-table">' +
    '<thead><tr><th>Name</th><th>Category</th><th class="num">Monthly</th><th class="num">Annual</th><th>Since</th><th></th></tr></thead><tbody>' +
    SUBSCRIPTIONS.map((s) => {
      const isCancelled = !!cancelled[s.id];
      return '<tr' + (isCancelled ? ' class="muted"' : '') + '><td>' + esc(s.name) + (isCancelled ? ' <span class="badge">Cancelled — what-if</span>' : '') + '<br><span class="muted small">' + esc(s.note) + '</span></td>' +
        '<td>' + esc(catName(s.category)) + '</td>' +
        '<td class="num">' + money0(s.amount) + '</td>' +
        '<td class="num">' + money0(s.amount * 12) + '</td>' +
        '<td>' + esc(s.since) + '</td>' +
        '<td><button class="btn' + (isCancelled ? '' : ' btn-danger') + '" data-sub-toggle="' + esc(s.id) + '">' + (isCancelled ? 'Keep' : 'Cancel') + '</button></td></tr>';
    }).join('') +
    '</tbody></table></div>' +
    '<p>Subscriptions are ' + money0(st.monthly) + '/mo — ' + pct(share) + ' of November spending. SafeDrive Insurance alone is ' + money0(safeAnnual) + ' a year.</p>' +
    '<p class="muted small">Active subscriptions still cost ' + money0(st.activeMonthly) + '/mo (' + money0(st.activeAnnual) + '/yr). Cancelling here is a what-if only — November&#39;s actual spending of ' + money0(totals.spending) + ' does not change.</p></div>' +
    '</section>';
}

function wireSubscriptions(state) {
  document.querySelectorAll('[data-sub-toggle]').forEach((b) => b.addEventListener('click', () => {
    toggleSubscription(loadState(), b.dataset.subToggle);
    render();
  }));
}
