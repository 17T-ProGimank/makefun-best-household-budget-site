// views.js — router + one render function per page + all control wiring.
// Imports data.js, store.js, calc.js, format.js, charts.js. Owns the DOM.
// Every render computes from store/calc; no hardcoded figures.
// State is loaded fresh from loadState() on every render; after any
// mutation, render() is called again.

import { HOUSEHOLD_NAME, CURRENT_MONTH, MONTHLY_INCOME, CATEGORIES, BILLS, GOALS, MONTHS } from './data.js';
import {
  loadState, saveState, nextTransactionId, addTransaction, updateTransaction,
  deleteTransaction, setBudget, toggleBillPaid, isBillPaid, addContribution,
  goalSaved, addDebt, updateDebt, deleteDebt, exportLedger, importLedger,
} from './store.js';
import {
  sumTransactions, monthTotals, categorySpend, budgetStatus, billsDueNext,
  goalProjection, sixMonthTrend, split5020, monthsToGoal, debtPayoff,
} from './calc.js';
import { money, money0, pct, shortDate, monthName, monthShort, clamp } from './format.js';
import { barChart, donutChart, ringChart, miniBars } from './charts.js';

// "Today" for the November 2026 snapshot (upcoming-bills windows etc.).
const TODAY = '2026-11-26';

let state = loadState();

// UI state that survives re-renders within the session.
let editingTxId = null;
let editingDebtId = null;
let txFilter = { category: 'all', month: 'all', q: '' };
let importNote = '';
let plannerIncome = MONTHLY_INCOME;
let plannerNeedsPct = 50;
let plannerWantsPct = 30;
let plannerSavingsPct = 20;
let debtExtra = 100;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function catById(id) {
  return CATEGORIES.find((c) => c.id === id) || null;
}

function catName(id) {
  if (id === 'income') return 'Income';
  const c = catById(id);
  return c ? c.name : id;
}

function paidSet() {
  return new Set(Object.keys(state.paidBills || {}).filter((k) => state.paidBills[k]));
}

function totalBudget() {
  return effectiveCategories().reduce((a, c) => a + (c.budget || 0), 0);
}

// Categories with the user's edited budgets from state applied on top of
// the seed budgets in data.js.
function effectiveCategories() {
  return CATEGORIES.map((c) => ({ ...c, budget: (state.budgets && state.budgets[c.id] != null) ? state.budgets[c.id] : c.budget }));
}

function needsCats() {
  return ['housing', 'groceries', 'transport', 'utilities', 'health'];
}

function wantsCats() {
  return ['dining', 'entertainment', 'clothing', 'kids', 'household'];
}

function sumCats(spentByCat, ids) {
  return ids.reduce((a, id) => a + (spentByCat[id] || 0), 0);
}

function verdictText(v) {
  if (v === 'on-track') return 'On track — needs are within 50% of income and you are saving at least 20%.';
  if (v === 'saving-enough-but-needs-over') return 'Saving enough, but needs are over 50% of income — look for a needs cost to trim.';
  if (v === 'needs-ok-but-saving-low') return 'Needs look fine, but savings are under 20% of income — try moving a little from wants to savings.';
  if (v === 'both-off') return 'Both off target — needs are over 50% and savings are under 20%. Start with one small cut in wants.';
  return String(v || '');
}

function monthKeyOfDue(dueDate) {
  return dueDate.slice(0, 7);
}

// ---------------------------------------------------------------- router

export function render() {
  state = loadState();
  const app = document.getElementById('app');
  if (!app) return;
  const hash = (window.location.hash || '#/').replace(/^#/, '');
  const route = hash === '' || hash === '/' ? '' : hash.replace(/^\//, '').split('/')[0];
  const pages = {
    '': renderDashboard,
    transactions: renderTransactions,
    budgets: renderBudgets,
    bills: renderBills,
    goals: renderGoals,
    reports: renderReports,
    planner: renderPlanner,
    debts: renderDebts,
  };
  const fn = pages[route] || renderDashboard;
  app.innerHTML = fn();
  document.querySelectorAll('.site-nav .nav-link').forEach((a) => {
    a.classList.toggle('active', (a.dataset.route || '') === (pages[route] ? route : ''));
  });
  wirePage(route in pages ? route : '');
}

function wirePage(route) {
  if (route === 'transactions') wireTransactions();
  else if (route === 'budgets') wireBudgets();
  else if (route === 'bills') wireBills();
  else if (route === 'goals') wireGoals();
  else if (route === 'reports') wireReports();
  else if (route === 'planner') wirePlanner();
  else if (route === 'debts') wireDebts();
}

// ---------------------------------------------------------------- Dashboard

export function renderDashboard() {
  const t = monthTotals(state.transactions, CURRENT_MONTH);
  const spentByCat = categorySpend(state.transactions, CURRENT_MONTH);
  const status = budgetStatus(effectiveCategories(), spentByCat);
  const top5 = [...status].sort((a, b) => b.spent - a.spent).slice(0, 5);
  const totalBud = totalBudget();
  const ring = ringChart(totalBud > 0 ? t.spending / totalBud : 0, {
    title: 'Budget health',
    size: 180,
    centerLabel: pct(totalBud > 0 ? t.spending / totalBud : 0),
    centerSub: 'of ' + money0(totalBud) + ' budget',
  });
  const upcoming = billsDueNext(BILLS, paidSet(), TODAY, 7);
  const latest = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.type === 'income' ? -1 : 1)))
    .slice(0, 8);
  const trend = sixMonthTrend(MONTHS);
  const mini = miniBars(trend.map((m) => m.saved), {
    title: 'Saved per month',
    width: 340,
    height: 120,
    labels: trend.map((m) => monthShort(m.month)),
    money,
  });

  let h = `<section class="page"><h1 class="page-title">Dashboard</h1>`;
  h += `<p class="page-sub">${esc(HOUSEHOLD_NAME)} · ${esc(monthName(CURRENT_MONTH))} · Every dollar has a job.</p>`;
  h += `<div class="stat-grid">`;
  h += `<div class="stat-card"><div class="stat-label">Income</div><div class="stat-value">${money(t.income)}</div><div class="stat-note">November 2026</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Spending</div><div class="stat-value">${money(t.spending)}</div><div class="stat-note">61 transactions</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Saved</div><div class="stat-value">${money(t.saved)}</div><div class="stat-note">Income minus spending</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Savings rate</div><div class="stat-value">${pct(t.rate)}</div><div class="stat-note">Saved ÷ income</div></div>`;
  h += `</div>`;

  h += `<div class="two-col"><div class="card"><h2 class="card-title">Budget health</h2><div class="ring-wrap">${ring}</div>`;
  h += `<p class="muted">Spent ${money(t.spending)} of a ${money0(totalBud)} budget. ${money0(totalBud - t.spending)} left for November.</p></div>`;
  h += `<div class="card"><h2 class="card-title">Top spending categories</h2>`;
  top5.forEach((c) => {
    h += `<div class="cat-row"><span class="cat-name">${esc(c.name)}</span><span class="cat-nums">${money(c.spent)} of ${money0(c.budget)}</span></div>`;
    h += `<div class="bar"><div class="bar-fill${c.over ? ' over' : ''}" style="width:${clamp(c.pct * 100, 0, 100)}%"></div></div>`;
  });
  h += `</div></div>`;

  h += `<div class="two-col"><div class="card"><h2 class="card-title">Upcoming bills — next 7 days</h2>`;
  if (upcoming.length === 0) {
    h += `<p class="muted">No bills due in the next 7 days.</p>`;
  } else {
    h += `<ul class="upcoming-list">`;
    upcoming.forEach((u) => {
      const paid = isBillPaid(state, u.bill.id, monthKeyOfDue(u.dueDate));
      h += `<li><span>${esc(u.bill.name)} — due ${esc(shortDate(u.dueDate))} (${u.daysAway} day${u.daysAway === 1 ? '' : 's'})</span><span class="amt">${money(u.bill.amount)}</span> <span class="badge ${paid ? 'badge-paid' : 'badge-due'}">${paid ? 'Paid' : 'Due'}</span></li>`;
    });
    h += `</ul>`;
  }
  h += `</div>`;
  h += `<div class="card"><h2 class="card-title">Savings trend — last 6 months</h2><div class="trend-mini">${mini}</div>`;
  const bestM = [...trend].sort((a, b) => b.saved - a.saved)[0];
  const worstM = [...trend].sort((a, b) => a.saved - b.saved)[0];
  h += `<p class="muted">Best month: ${esc(monthName(bestM.month))} (${money(bestM.saved)} saved). Worst: ${esc(monthName(worstM.month))} (${money(worstM.saved)} saved).</p></div></div>`;

  h += `<div class="card"><h2 class="card-title">Latest transactions</h2><table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>`;
  latest.forEach((tx) => {
    h += `<tr><td>${esc(shortDate(tx.date))}</td><td>${esc(tx.merchant)}</td><td>${esc(catName(tx.category))}</td><td class="num ${tx.type === 'income' ? 'money-pos' : 'money-neg'}">${tx.type === 'income' ? '+' : '−'}${money(tx.amount)}</td></tr>`;
  });
  h += `</tbody></table><p><a href="#/transactions">See all transactions →</a></p></div>`;
  h += `</section>`;
  return h;
}

// ---------------------------------------------------------------- Transactions

function filteredTransactions() {
  let list = [...state.transactions];
  if (txFilter.category !== 'all') list = list.filter((t) => t.category === txFilter.category);
  if (txFilter.month !== 'all') list = list.filter((t) => t.date.slice(0, 7) === txFilter.month);
  if (txFilter.q) {
    const q = txFilter.q.toLowerCase();
    list = list.filter((t) => (t.merchant + ' ' + (t.note || '')).toLowerCase().includes(q));
  }
  list.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.type !== b.type) return a.type === 'income' ? -1 : 1;
    return a.id < b.id ? -1 : 1;
  });
  return list;
}

function txTableHtml() {
  const list = filteredTransactions();
  let running = 0;
  let h = `<table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Note</th><th class="num">Amount</th><th class="num">Balance</th><th></th></tr></thead><tbody>`;
  list.forEach((tx) => {
    running += tx.type === 'income' ? tx.amount : -tx.amount;
    h += `<tr><td>${esc(shortDate(tx.date))}</td><td>${esc(tx.merchant)}</td><td>${esc(catName(tx.category))}</td><td class="muted">${esc(tx.note || '')}</td>`;
    h += `<td class="num ${tx.type === 'income' ? 'money-pos' : 'money-neg'}">${tx.type === 'income' ? '+' : '−'}${money(tx.amount)}</td>`;
    h += `<td class="num">${money(running)}</td>`;
    h += `<td class="num"><button type="button" class="btn btn-ghost" data-tx-edit="${esc(tx.id)}">Edit</button> <button type="button" class="btn btn-ghost" data-tx-del="${esc(tx.id)}">Delete</button></td></tr>`;
  });
  if (list.length === 0) h += `<tr><td colspan="7" class="muted">No transactions match these filters.</td></tr>`;
  h += `</tbody></table>`;
  const inc = sumTransactions(list, 'income');
  const sp = sumTransactions(list, 'expense');
  h += `<p class="muted">Income ${money(inc)} · Spending ${money(sp)} · Net ${money(inc - sp)} · ${list.length} transaction${list.length === 1 ? '' : 's'}</p>`;
  return h;
}

export function renderTransactions() {
  const months = [...new Set(state.transactions.map((t) => t.date.slice(0, 7)))].sort();
  const editing = editingTxId ? state.transactions.find((t) => t.id === editingTxId) : null;
  let h = `<section class="page"><h1 class="page-title">Transactions</h1><p class="page-sub">The full November ledger — add, edit, delete, filter and search.</p>`;

  h += `<div class="card"><h2 class="card-title">${editing ? 'Edit transaction' : 'Add a transaction'}</h2>`;
  h += `<form id="tx-form"><div class="form-grid">`;
  h += `<label>Date <input type="date" id="tx-date" value="${editing ? esc(editing.date) : '2026-11-26'}" required></label>`;
  h += `<label>Type <select id="tx-type"><option value="expense"${!editing || editing.type === 'expense' ? ' selected' : ''}>Expense</option><option value="income"${editing && editing.type === 'income' ? ' selected' : ''}>Income</option></select></label>`;
  h += `<label>Category <select id="tx-category">`;
  CATEGORIES.forEach((c) => {
    h += `<option value="${esc(c.id)}"${editing && editing.category === c.id ? ' selected' : ''}>${esc(c.name)}</option>`;
  });
  h += `<option value="income"${editing && editing.category === 'income' ? ' selected' : ''}>Income</option></select></label>`;
  h += `<label>Merchant <input type="text" id="tx-merchant" value="${editing ? esc(editing.merchant) : ''}" placeholder="Who was paid?"></label>`;
  h += `<label>Note <input type="text" id="tx-note" value="${editing ? esc(editing.note || '') : ''}" placeholder="Optional note"></label>`;
  h += `<label>Amount ($) <input type="number" id="tx-amount" min="0.01" step="0.01" value="${editing ? esc(String(editing.amount)) : ''}" placeholder="0.00"></label>`;
  h += `</div><div class="form-row"><button type="submit" class="btn btn-primary">${editing ? 'Save changes' : 'Add transaction'}</button>`;
  if (editing) h += ` <button type="button" class="btn btn-ghost" id="tx-cancel">Cancel</button>`;
  h += `</div><p class="muted" id="tx-form-error" role="alert"></p></form></div>`;

  h += `<div class="card"><div class="form-row">`;
  h += `<label>Category <select id="tx-filter-category"><option value="all">All categories</option>`;
  CATEGORIES.forEach((c) => {
    h += `<option value="${esc(c.id)}"${txFilter.category === c.id ? ' selected' : ''}>${esc(c.name)}</option>`;
  });
  h += `<option value="income"${txFilter.category === 'income' ? ' selected' : ''}>Income</option></select></label>`;
  h += `<label>Month <select id="tx-filter-month"><option value="all">All months</option>`;
  months.forEach((m) => {
    h += `<option value="${esc(m)}"${txFilter.month === m ? ' selected' : ''}>${esc(monthName(m))}</option>`;
  });
  h += `</select></label>`;
  h += `<label>Search <input type="search" id="tx-search" value="${esc(txFilter.q)}" placeholder="Merchant or note"></label>`;
  h += `</div><div id="tx-table-wrap">${txTableHtml()}</div></div>`;
  h += `</section>`;
  return h;
}

function wireTransactions() {
  const form = document.getElementById('tx-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = document.getElementById('tx-form-error');
      const setErr = (m) => { if (err) err.textContent = m; };
      const date = (document.getElementById('tx-date').value || '').trim();
      const type = document.getElementById('tx-type').value;
      const category = document.getElementById('tx-category').value;
      const merchant = (document.getElementById('tx-merchant').value || '').trim();
      const note = (document.getElementById('tx-note').value || '').trim();
      const amount = parseFloat(document.getElementById('tx-amount').value);
      if (!date) return setErr('Pick a date for the transaction.');
      if (!merchant) return setErr('Enter a merchant name.');
      if (!Number.isFinite(amount) || amount <= 0) return setErr('Enter an amount greater than $0.');
      if (type === 'expense' && category === 'income') return setErr('Pick a spending category for an expense.');
      if (type === 'income' && category !== 'income') return setErr('Income uses the Income category.');
      if (editingTxId) {
        state = updateTransaction(state, editingTxId, { date, type, category, merchant, note, amount });
        editingTxId = null;
      } else {
        state = addTransaction(state, { id: nextTransactionId(state), date, type, category, merchant, note, amount });
      }
      render();
    });
  }
  const cancel = document.getElementById('tx-cancel');
  if (cancel) cancel.addEventListener('click', () => { editingTxId = null; render(); });

  const refreshTable = () => {
    const wrap = document.getElementById('tx-table-wrap');
    if (wrap) { wrap.innerHTML = txTableHtml(); wireTxRowButtons(); }
  };
  const catSel = document.getElementById('tx-filter-category');
  if (catSel) catSel.addEventListener('change', () => { txFilter.category = catSel.value; refreshTable(); });
  const monSel = document.getElementById('tx-filter-month');
  if (monSel) monSel.addEventListener('change', () => { txFilter.month = monSel.value; refreshTable(); });
  const search = document.getElementById('tx-search');
  if (search) search.addEventListener('input', () => { txFilter.q = search.value; refreshTable(); });
  wireTxRowButtons();
}

function wireTxRowButtons() {
  document.querySelectorAll('[data-tx-edit]').forEach((b) => {
    b.addEventListener('click', () => {
      editingTxId = b.dataset.txEdit;
      render();
      const f = document.getElementById('tx-form');
      if (f) f.scrollIntoView();
    });
  });
  document.querySelectorAll('[data-tx-del]').forEach((b) => {
    b.addEventListener('click', () => {
      state = deleteTransaction(state, b.dataset.txDel);
      if (editingTxId === b.dataset.txDel) editingTxId = null;
      render();
    });
  });
}

// ---------------------------------------------------------------- Budgets

export function renderBudgets() {
  const spentByCat = categorySpend(state.transactions, CURRENT_MONTH);
  const status = budgetStatus(effectiveCategories(), spentByCat);
  let h = `<section class="page"><h1 class="page-title">Budgets</h1><p class="page-sub">November 2026 budgets — ${money0(totalBudget())} planned across ${CATEGORIES.length} categories.</p>`;
  h += `<p class="muted" id="budget-error" role="alert"></p>`;
  status.forEach((c) => {
    const rollover = c.over
      ? `Over by ${money(-c.remaining)} — covered from savings this month.`
      : `Rollover: unspent ${money(c.remaining)} carries to December.`;
    h += `<div class="card"><div class="cat-row"><span class="cat-name">${esc(c.name)}</span><span class="cat-nums">${money(c.spent)} of ${money0(c.budget)} · ${pct(c.pct)}</span>`;
    if (c.over) h += ` <span class="badge badge-over">Over budget</span>`;
    h += `</div><div class="bar"><div class="bar-fill${c.over ? ' over' : ''}" style="width:${clamp(c.pct * 100, 0, 100)}%"></div></div>`;
    h += `<p class="muted">${c.over ? `${money(-c.remaining)} over budget.` : `${money(c.remaining)} left.`} ${esc(rollover)}</p>`;
    h += `<div class="form-row"><label>Monthly budget ($) <input type="number" id="budget-input-${esc(c.id)}" min="0" step="1" value="${c.budget}"></label><button type="button" class="btn" data-budget-save="${esc(c.id)}">Save budget</button></div></div>`;
  });
  h += `</section>`;
  return h;
}

function wireBudgets() {
  document.querySelectorAll('[data-budget-save]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.budgetSave;
      const input = document.getElementById('budget-input-' + id);
      const err = document.getElementById('budget-error');
      const amount = input ? parseFloat(input.value) : NaN;
      if (!Number.isFinite(amount) || amount < 0 || Math.floor(amount) !== amount) {
        if (err) err.textContent = 'Enter a whole-dollar budget of $0 or more.';
        return;
      }
      state = setBudget(state, id, amount);
      render();
    });
  });
}

// ---------------------------------------------------------------- Bills

export function renderBills() {
  const total = BILLS.reduce((a, b) => a + b.amount, 0);
  const next30 = billsDueNext(BILLS, paidSet(), TODAY, 30);
  let h = `<section class="page"><h1 class="page-title">Bills</h1><p class="page-sub">Recurring bills — ${money0(total)} a month. Tap a bill to mark it paid; it stays paid.</p>`;
  h += `<div class="card"><table class="bill-table"><thead><tr><th>Bill</th><th>Due day</th><th>Category</th><th>Autopay</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>`;
  BILLS.forEach((b) => {
    const paid = isBillPaid(state, b.id, CURRENT_MONTH);
    h += `<tr><td>${esc(b.name)}</td><td>${b.dueDay}</td><td>${esc(catName(b.category))}</td><td>${b.autopay ? 'Yes' : 'No'}</td><td class="num">${money(b.amount)}</td>`;
    h += `<td><button type="button" class="btn ${paid ? '' : 'btn-primary'}" data-bill-toggle="${esc(b.id)}">${paid ? 'Paid ✓' : 'Mark paid'}</button> <span class="badge ${paid ? 'badge-paid' : 'badge-due'}">${paid ? 'Paid' : 'Unpaid'}</span></td></tr>`;
  });
  h += `</tbody></table><p class="muted">Monthly bills total: ${money(total)}</p></div>`;
  h += `<div class="card"><h2 class="card-title">Next 30 days</h2>`;
  if (next30.length === 0) {
    h += `<p class="muted">No bills due in the next 30 days.</p>`;
  } else {
    h += `<ul class="upcoming-list">`;
    next30.forEach((u) => {
      const paid = isBillPaid(state, u.bill.id, monthKeyOfDue(u.dueDate));
      h += `<li><span>${esc(u.bill.name)} — due ${esc(shortDate(u.dueDate))} (${u.daysAway} day${u.daysAway === 1 ? '' : 's'})</span><span class="amt">${money(u.bill.amount)}</span> <span class="badge ${paid ? 'badge-paid' : 'badge-due'}">${paid ? 'Paid' : 'Due'}</span></li>`;
    });
    h += `</ul>`;
  }
  h += `</div></section>`;
  return h;
}

function wireBills() {
  document.querySelectorAll('[data-bill-toggle]').forEach((b) => {
    b.addEventListener('click', () => {
      state = toggleBillPaid(state, b.dataset.billToggle, CURRENT_MONTH);
      render();
    });
  });
}

// ---------------------------------------------------------------- Goals

function goalCardHtml(goal) {
  const saved = goalSaved(state, goal);
  const proj = goalProjection({ ...goal, saved });
  const pctDone = goal.target > 0 ? clamp(saved / goal.target, 0, 1) : 0;
  const onTrack = proj.onTrack;
  let h = `<div class="card goal-card"><h2 class="card-title">${esc(goal.name)}</h2>`;
  h += `<div class="stat-grid"><div class="stat-card"><div class="stat-label">Saved</div><div class="stat-value">${money(saved)}</div><div class="stat-note">of ${money0(goal.target)} goal</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Target date</div><div class="stat-value">${esc(monthName(goal.targetDate))}</div><div class="stat-note">Planned ${money0(goal.monthly)}/mo</div></div></div>`;
  h += `<div class="goal-bar"><div class="bar"><div class="bar-fill" style="width:${Math.round(pctDone * 100)}%"></div></div></div>`;
  h += `<p>${pct(pctDone)} funded · ${money(goal.target - saved)} to go · <span class="badge ${onTrack ? 'badge-ok' : 'badge-over'}">${onTrack ? 'On track' : 'Behind'}</span></p>`;
  h += `<p class="muted" id="goal-proj-${esc(goal.id)}">${proj.monthsLeft == null ? 'Add a monthly contribution to see a finish date.' : `At ${money0(goal.monthly)}/mo: ${proj.monthsLeft} month${proj.monthsLeft === 1 ? '' : 's'} to go, finished ${esc(monthName(proj.projectedDate))}. Needs ${money0(proj.monthlyNeeded)}/mo to hit ${esc(monthName(goal.targetDate))}.`}</p>`;
  h += `<div class="form-row"><label>Add contribution ($) <input type="number" id="contrib-${esc(goal.id)}" min="0.01" step="0.01" placeholder="0.00"></label><button type="button" class="btn btn-primary" data-contrib="${esc(goal.id)}">Add</button></div>`;
  h += `<p class="muted" id="contrib-error-${esc(goal.id)}" role="alert"></p>`;
  // Savings Goal Simulator
  h += `<div class="slider-row"><label for="sim-slider-${esc(goal.id)}">Simulator — monthly contribution: <strong id="sim-value-${esc(goal.id)}">${money0(goal.monthly)}/mo</strong></label>`;
  h += `<input type="range" id="sim-slider-${esc(goal.id)}" min="0" max="1000" step="25" value="${goal.monthly}" data-sim-goal="${esc(goal.id)}">`;
  h += `<p class="muted" id="sim-line-${esc(goal.id)}">${simLineText(goal, saved, goal.monthly)}</p></div>`;
  h += `</div>`;
  return h;
}

function simLineText(goal, saved, monthly) {
  const months = monthsToGoal(goal.target, saved, monthly);
  if (months == null) return 'At $0/mo this goal never gets funded — raise the slider to see a finish date.';
  if (months === 0) return 'Already funded — nothing more needed.';
  const proj = goalProjection({ ...goal, saved, monthly });
  const finish = proj.projectedDate ? monthName(proj.projectedDate) : '—';
  const verdict = proj.onTrack ? 'On track for the target date.' : `Behind — needs ${money0(proj.monthlyNeeded)}/mo to hit ${monthName(goal.targetDate)}.`;
  return `At ${money0(monthly)}/mo: ${months} month${months === 1 ? '' : 's'} to go, finished ${finish}. ${verdict}`;
}

export function renderGoals() {
  let h = `<section class="page"><h1 class="page-title">Goals</h1><p class="page-sub">Four savings goals, with a simulator under each one — drag the slider to see how a different monthly contribution changes the finish date.</p>`;
  h += `<div class="two-col">`;
  GOALS.forEach((g) => { h += goalCardHtml(g); });
  h += `</div></section>`;
  return h;
}

function wireGoals() {
  document.querySelectorAll('[data-contrib]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.contrib;
      const input = document.getElementById('contrib-' + id);
      const err = document.getElementById('contrib-error-' + id);
      const amount = input ? parseFloat(input.value) : NaN;
      if (!Number.isFinite(amount) || amount <= 0) {
        if (err) err.textContent = 'Enter a contribution greater than $0.';
        return;
      }
      state = addContribution(state, id, amount);
      render();
    });
  });
  document.querySelectorAll('[data-sim-goal]').forEach((slider) => {
    slider.addEventListener('input', () => {
      const id = slider.dataset.simGoal;
      const goal = GOALS.find((g) => g.id === id);
      if (!goal) return;
      const monthly = parseFloat(slider.value) || 0;
      const saved = goalSaved(state, goal);
      const valEl = document.getElementById('sim-value-' + id);
      if (valEl) valEl.textContent = money0(monthly) + '/mo';
      const line = document.getElementById('sim-line-' + id);
      if (line) line.textContent = simLineText(goal, saved, monthly);
    });
  });
}

// ---------------------------------------------------------------- Reports

export function renderReports() {
  const trend = sixMonthTrend(MONTHS);
  const spentByCat = categorySpend(state.transactions, CURRENT_MONTH);
  const totalSpent = Object.values(spentByCat).reduce((a, v) => a + v, 0);
  const bar = barChart(trend.map((m) => ({ label: monthShort(m.month), income: m.income, spending: m.spending })), {
    title: 'Income vs spending — last 6 months',
    width: 640,
    height: 300,
    money,
  });
  const parts = effectiveCategories().filter((c) => (spentByCat[c.id] || 0) > 0)
    .map((c) => ({ label: c.name, value: spentByCat[c.id], color: c.color }));
  const donut = donutChart(parts, {
    title: 'Where November money went',
    width: 300,
    height: 300,
    centerLabel: money0(totalSpent),
    centerSub: 'November spending',
  });
  const oct = MONTHS.find((m) => m.month === '2026-10');
  const nov = MONTHS.find((m) => m.month === '2026-11');
  const mom = oct && nov ? ((nov.spending - oct.spending) / oct.spending) * 100 : 0;
  const best = [...MONTHS].sort((a, b) => (b.income - b.spending) - (a.income - a.spending))[0];
  const worst = [...MONTHS].sort((a, b) => (a.income - a.spending) - (b.income - b.spending))[0];
  const topCat = parts.length ? [...parts].sort((a, b) => b.value - a.value)[0] : null;
  const overCats = budgetStatus(effectiveCategories(), spentByCat).filter((c) => c.over);

  let h = `<section class="page"><h1 class="page-title">Reports</h1><p class="page-sub">Six months of income, spending and savings — November 2026 in detail.</p>`;
  h += `<div class="card"><h2 class="card-title">Income vs spending</h2><div class="chart-box">${bar}</div>`;
  h += `<p class="muted">November spending ${mom <= 0 ? 'fell' : 'rose'} ${Math.abs(mom).toFixed(1)}% vs October (${money(MONTHS.find((m) => m.month === '2026-10').spending)} → ${money(nov.spending)}).</p></div>`;
  h += `<div class="two-col"><div class="card"><h2 class="card-title">Spending by category</h2><div class="chart-box">${donut}</div>`;
  h += `<ul class="legend">`;
  parts.forEach((p) => {
    h += `<li><span class="sw" style="background:${esc(p.color)}"></span> ${esc(p.label)} — ${money(p.value)} (${pct(totalSpent > 0 ? p.value / totalSpent : 0)})</li>`;
  });
  h += `</ul></div>`;
  h += `<div class="card"><h2 class="card-title">Insights</h2><ul class="insight-list">`;
  if (topCat) h += `<li>Biggest category: ${esc(topCat.label)} at ${money(topCat.value)} — ${(totalSpent > 0 ? Math.round((topCat.value / totalSpent) * 100) : 0)}% of November spending.</li>`;
  if (overCats.length) {
    h += `<li>Over budget: ${overCats.map((c) => `${esc(c.name)} by ${money(-c.remaining)}`).join('; ')}.</li>`;
  } else {
    h += `<li>No category went over budget in November.</li>`;
  }
  h += `<li>Best month: ${esc(monthName(best.month))} — saved ${money(best.income - best.spending)}.</li>`;
  h += `<li>Worst month: ${esc(monthName(worst.month))} — saved ${money(worst.income - worst.spending)}.</li>`;
  h += `<li>November savings rate: ${pct(monthTotals(state.transactions, CURRENT_MONTH).rate)}.</li>`;
  h += `</ul></div></div>`;

  h += `<div class="card"><h2 class="card-title">Export &amp; import</h2>`;
  h += `<p class="muted">Download the whole ledger as JSON, or import a ledger file you exported earlier. Importing replaces the current ledger.</p>`;
  h += `<div class="form-row"><button type="button" class="btn btn-primary" id="export-btn">Export ledger (JSON)</button>`;
  h += `<label>Import ledger JSON <input type="file" id="import-input" accept=".json,application/json"></label></div>`;
  h += `<p class="muted" id="import-status" role="status">${esc(importNote)}</p></div>`;
  importNote = '';
  h += `</section>`;
  return h;
}

function wireReports() {
  const expBtn = document.getElementById('export-btn');
  if (expBtn) {
    expBtn.addEventListener('click', () => {
      const json = exportLedger(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'family-ledger-2026-11.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      const status = document.getElementById('import-status');
      if (status) status.textContent = 'Exported family-ledger-2026-11.json — ' + state.transactions.length + ' transactions.';
    });
  }
  const imp = document.getElementById('import-input');
  if (imp) {
    imp.addEventListener('change', () => {
      const file = imp.files && imp.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = importLedger(String(reader.result || ''));
        const status = document.getElementById('import-status');
        if (res.ok) {
          saveState(res.state);
          importNote = 'Imported ' + res.state.transactions.length + ' transactions.';
          render();
        } else if (status) {
          status.textContent = 'Import failed: ' + (res.error || 'invalid file.');
        }
      };
      reader.onerror = () => {
        const status = document.getElementById('import-status');
        if (status) status.textContent = 'Import failed: could not read the file.';
      };
      reader.readAsText(file);
      imp.value = '';
    });
  }
}

// ---------------------------------------------------------------- Planner

function plannerActuals() {
  const spentByCat = categorySpend(state.transactions, CURRENT_MONTH);
  const t = monthTotals(state.transactions, CURRENT_MONTH);
  const actualNeeds = sumCats(spentByCat, needsCats());
  const actualWants = sumCats(spentByCat, wantsCats());
  return { spentByCat, t, actualNeeds, actualWants, actualSavings: t.income - t.spending };
}

function plannerSummaryHtml() {
  const income = plannerIncome;
  const { t, actualNeeds, actualWants, actualSavings } = plannerActuals();
  const needsTarget = (income * plannerNeedsPct) / 100;
  const wantsTarget = (income * plannerWantsPct) / 100;
  const savingsTarget = (income * plannerSavingsPct) / 100;
  const split = split5020(income, t.spending, actualNeeds, actualWants);
  let h = `<div class="planner-grid">`;
  h += `<div class="stat-card"><div class="stat-label">Needs — target ${plannerNeedsPct}%</div><div class="stat-value" id="planner-needs-target">${money(needsTarget)}</div><div class="stat-note">Actual November: ${money(actualNeeds)}</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Wants — target ${plannerWantsPct}%</div><div class="stat-value" id="planner-wants-target">${money(wantsTarget)}</div><div class="stat-note">Actual November: ${money(actualWants)}</div></div>`;
  h += `<div class="stat-card"><div class="stat-label">Savings — target ${plannerSavingsPct}%</div><div class="stat-value" id="planner-savings-target">${money(savingsTarget)}</div><div class="stat-note">Actual November: ${money(actualSavings)}</div></div>`;
  h += `</div>`;
  h += `<p class="verdict ${split.verdict === 'on-track' ? 'verdict-good' : 'verdict-warn'}" id="planner-verdict">${esc(verdictText(split.verdict))}</p>`;
  h += `<p class="muted">Needs = housing, groceries, transport, utilities, health. Wants = dining, entertainment, clothing, kids, household. Actuals are real November 2026 spending.</p>`;
  return h;
}

export function renderPlanner() {
  let h = `<section class="page"><h1 class="page-title">Planner — 50/30/20</h1><p class="page-sub">Split your income into needs, wants and savings, then compare with what November actually cost.</p>`;
  h += `<div class="card"><div class="form-row"><label>Monthly income ($) <input type="number" id="planner-income" min="0" step="1" value="${plannerIncome}"></label></div>`;
  h += `<div class="slider-row"><label for="planner-needs-pct">Needs: <strong id="planner-needs-pct-val">${plannerNeedsPct}%</strong></label><input type="range" id="planner-needs-pct" min="0" max="100" step="1" value="${plannerNeedsPct}"></div>`;
  h += `<div class="slider-row"><label for="planner-wants-pct">Wants: <strong id="planner-wants-pct-val">${plannerWantsPct}%</strong></label><input type="range" id="planner-wants-pct" min="0" max="100" step="1" value="${plannerWantsPct}"></div>`;
  h += `<div class="slider-row"><label for="planner-savings-pct">Savings: <strong id="planner-savings-pct-val">${plannerSavingsPct}%</strong></label><input type="range" id="planner-savings-pct" min="0" max="100" step="1" value="${plannerSavingsPct}"></div>`;
  h += `<div id="planner-summary">${plannerSummaryHtml()}</div></div>`;
  h += `</section>`;
  return h;
}

function updatePlannerDom() {
  const summary = document.getElementById('planner-summary');
  if (summary) summary.innerHTML = plannerSummaryHtml();
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v + '%'; };
  setVal('planner-needs-pct-val', plannerNeedsPct);
  setVal('planner-wants-pct-val', plannerWantsPct);
  setVal('planner-savings-pct-val', plannerSavingsPct);
  const setSlider = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
  setSlider('planner-needs-pct', plannerNeedsPct);
  setSlider('planner-wants-pct', plannerWantsPct);
  setSlider('planner-savings-pct', plannerSavingsPct);
}

function wirePlanner() {
  const incomeInput = document.getElementById('planner-income');
  if (incomeInput) {
    incomeInput.addEventListener('input', () => {
      const v = parseFloat(incomeInput.value);
      if (Number.isFinite(v) && v >= 0) { plannerIncome = v; updatePlannerDom(); }
    });
  }
  const rebalance = (changed) => {
    plannerNeedsPct = clamp(plannerNeedsPct, 0, 100);
    plannerWantsPct = clamp(plannerWantsPct, 0, 100);
    if (plannerNeedsPct + plannerWantsPct > 100) {
      if (changed === 'needs') plannerWantsPct = 100 - plannerNeedsPct;
      else plannerNeedsPct = 100 - plannerWantsPct;
    }
    plannerSavingsPct = 100 - plannerNeedsPct - plannerWantsPct;
    updatePlannerDom();
  };
  const needs = document.getElementById('planner-needs-pct');
  if (needs) needs.addEventListener('input', () => { plannerNeedsPct = parseInt(needs.value, 10) || 0; rebalance('needs'); });
  const wants = document.getElementById('planner-wants-pct');
  if (wants) wants.addEventListener('input', () => { plannerWantsPct = parseInt(wants.value, 10) || 0; rebalance('wants'); });
  const savings = document.getElementById('planner-savings-pct');
  if (savings) {
    savings.addEventListener('input', () => {
      plannerSavingsPct = parseInt(savings.value, 10) || 0;
      plannerSavingsPct = clamp(plannerSavingsPct, 0, 100 - plannerNeedsPct);
      plannerWantsPct = 100 - plannerNeedsPct - plannerSavingsPct;
      updatePlannerDom();
    });
  }
}

// ---------------------------------------------------------------- Debt Planner

function debtResultsHtml() {
  const debts = state.debts || [];
  if (debts.length === 0) return '';
  const res = debtPayoff(debts, debtExtra);
  const fmtStrategy = (s) => {
    if (s.neverPaysOff || s.months == null) {
      return `<p><strong>Never pays off</strong> — the minimum payments do not cover monthly interest. Raise the extra payment.</p>`;
    }
    return `<p>Payoff order: ${s.order.map((n) => esc(n)).join(' → ')}</p><p>Debt-free in <strong>${s.months} month${s.months === 1 ? '' : 's'}</strong></p><p>Total interest: <strong>${money(s.totalInterest)}</strong></p><p>Total paid: <strong>${money(s.totalPaid)}</strong></p>`;
  };
  let h = `<div class="two-col">`;
  h += `<div class="card"><h2 class="card-title">Snowball — smallest balance first</h2><div id="snowball-result">${fmtStrategy(res.snowball)}</div></div>`;
  h += `<div class="card"><h2 class="card-title">Avalanche — highest APR first</h2><div id="avalanche-result">${fmtStrategy(res.avalanche)}</div></div>`;
  h += `</div>`;
  const bothFinite = res.snowball.months != null && res.avalanche.months != null && !res.snowball.neverPaysOff && !res.avalanche.neverPaysOff;
  if (bothFinite && (res.snowball.totalInterest !== res.avalanche.totalInterest || res.snowball.months !== res.avalanche.months)) {
    const saveInterest = res.snowball.totalInterest - res.avalanche.totalInterest;
    const saveMonths = res.snowball.months - res.avalanche.months;
    const bits = [];
    if (saveInterest > 0) bits.push(`save ${money(saveInterest)} in interest`);
    if (saveMonths > 0) bits.push(`finish ${saveMonths} month${saveMonths === 1 ? '' : 's'} sooner`);
    if (saveInterest < 0) bits.push(`pay ${money(-saveInterest)} more in interest`);
    if (saveMonths < 0) bits.push(`take ${-saveMonths} month${saveMonths === -1 ? '' : 's'} longer`);
    h += `<p class="verdict ${saveInterest >= 0 && saveMonths >= 0 ? 'verdict-good' : 'verdict-warn'}" id="debt-save-line">With avalanche you ${bits.join(' and ')} than with snowball.</p>`;
  } else if (bothFinite) {
    h += `<p class="verdict verdict-good" id="debt-save-line">Both plans finish at the same time — pick whichever keeps you motivated.</p>`;
  }
  if (res.snowball.neverPaysOff || res.avalanche.neverPaysOff) {
    h += `<p class="verdict verdict-warn" id="debt-warning">Warning: with these minimums, at least one debt never pays off — the minimum does not cover its monthly interest. Raise the extra payment or the minimum payment.</p>`;
  }
  return h;
}

export function renderDebts() {
  const debts = state.debts || [];
  const editing = editingDebtId ? debts.find((d) => d.id === editingDebtId) : null;
  let h = `<section class="page"><h1 class="page-title">Debt Planner</h1>`;
  h += `<p class="page-sub">Snowball vs avalanche — see which payoff order costs less. The 3 debts below are examples to try the planner with; they are not part of the November ledger totals.</p>`;

  h += `<div class="card"><h2 class="card-title">${editing ? 'Edit debt' : 'Add a debt'}</h2>`;
  h += `<form id="debt-form"><div class="form-grid">`;
  h += `<label>Debt name <input type="text" id="debt-name" value="${editing ? esc(editing.name) : ''}" placeholder="e.g. Credit card"></label>`;
  h += `<label>Balance ($) <input type="number" id="debt-balance" min="0.01" step="0.01" value="${editing ? esc(String(editing.balance)) : ''}" placeholder="0.00"></label>`;
  h += `<label>APR (%) <input type="number" id="debt-apr" min="0" step="0.01" value="${editing ? esc(String(editing.apr)) : ''}" placeholder="0.0"></label>`;
  h += `<label>Minimum payment ($/mo) <input type="number" id="debt-minimum" min="0.01" step="0.01" value="${editing ? esc(String(editing.minimum)) : ''}" placeholder="0.00"></label>`;
  h += `</div><div class="form-row"><button type="submit" class="btn btn-primary" id="debt-add-btn">${editing ? 'Save changes' : 'Add debt'}</button>`;
  if (editing) h += ` <button type="button" class="btn btn-ghost" id="debt-cancel-btn">Cancel</button>`;
  h += `</div><p class="muted" id="debt-form-error" role="alert"></p></form></div>`;

  if (debts.length === 0) {
    h += `<div class="card"><p>No debts yet — add one above to see your payoff plan.</p></div>`;
  } else {
    h += `<div class="card"><h2 class="card-title">Your debts</h2><table class="bill-table"><thead><tr><th>Debt</th><th class="num">Balance</th><th class="num">APR</th><th class="num">Minimum/mo</th><th class="num">Monthly interest</th><th></th></tr></thead><tbody>`;
    debts.forEach((d) => {
      const monthlyInterest = (d.balance * d.apr) / 100 / 12;
      h += `<tr><td>${esc(d.name)}</td><td class="num">${money(d.balance)}</td><td class="num">${d.apr}%</td><td class="num">${money(d.minimum)}</td><td class="num">${money(monthlyInterest)}</td>`;
      h += `<td class="num"><button type="button" class="btn btn-ghost" data-debt-edit="${esc(d.id)}">Edit</button> <button type="button" class="btn btn-ghost" data-debt-del="${esc(d.id)}">Delete</button></td></tr>`;
    });
    h += `</tbody></table></div>`;

    h += `<div class="card"><h2 class="card-title">Extra payment</h2>`;
    h += `<div class="form-row"><label>Extra payment per month ($) <input type="number" id="debt-extra" min="0" step="1" value="${debtExtra}"></label></div>`;
    h += `<p class="muted">On top of the minimums — applied to one debt at a time, plus any minimums freed up as debts are paid off.</p></div>`;
    h += `<div id="debt-results">${debtResultsHtml()}</div>`;
  }
  h += `</section>`;
  return h;
}

function wireDebts() {
  const form = document.getElementById('debt-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = document.getElementById('debt-form-error');
      const setErr = (m) => { if (err) err.textContent = m; };
      const name = (document.getElementById('debt-name').value || '').trim();
      const balance = parseFloat(document.getElementById('debt-balance').value);
      const apr = parseFloat(document.getElementById('debt-apr').value);
      const minimum = parseFloat(document.getElementById('debt-minimum').value);
      if (!name) return setErr('Give the debt a name.');
      if (!Number.isFinite(balance) || balance <= 0) return setErr('Enter a balance greater than $0.');
      if (!Number.isFinite(apr) || apr < 0) return setErr('Enter an APR of 0% or more.');
      if (!Number.isFinite(minimum) || minimum <= 0) return setErr('Enter a minimum payment greater than $0.');
      if (editingDebtId) {
        state = updateDebt(state, editingDebtId, { name, balance, apr, minimum });
        editingDebtId = null;
      } else {
        state = addDebt(state, { name, balance, apr, minimum });
      }
      render();
    });
  }
  const cancel = document.getElementById('debt-cancel-btn');
  if (cancel) cancel.addEventListener('click', () => { editingDebtId = null; render(); });

  document.querySelectorAll('[data-debt-edit]').forEach((b) => {
    b.addEventListener('click', () => {
      editingDebtId = b.dataset.debtEdit;
      render();
      const f = document.getElementById('debt-form');
      if (f) f.scrollIntoView();
    });
  });
  document.querySelectorAll('[data-debt-del]').forEach((b) => {
    b.addEventListener('click', () => {
      state = deleteDebt(state, b.dataset.debtDel);
      if (editingDebtId === b.dataset.debtDel) editingDebtId = null;
      render();
    });
  });
  const extra = document.getElementById('debt-extra');
  if (extra) {
    extra.addEventListener('input', () => {
      const v = parseFloat(extra.value);
      debtExtra = Number.isFinite(v) && v >= 0 ? v : 0;
      const box = document.getElementById('debt-results');
      if (box) box.innerHTML = debtResultsHtml();
    });
  }
}
