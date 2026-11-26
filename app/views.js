// views.js — hash router + one render function per page for The Family Ledger.
// Imports state from store.js, seed data from data.js, math from calc.js,
// formatting from format.js and SVG builders from charts.js. Nothing here
// touches localStorage directly; every mutation goes through store.js and
// re-renders from the returned state.
//
// The household "today" is 26 November 2026, the last day covered by the
// seed ledger, so upcoming-bill windows are computed from that date.

import {
  loadState, addTransaction, updateTransaction, deleteTransaction,
  setBudget, toggleBillPaid, isBillPaid, addContribution, goalSaved,
  BILLS, GOALS,
} from './store.js';
import { CATEGORIES, MONTHS, CURRENT_MONTH, MONTHLY_INCOME } from './data.js';
import {
  monthTotals, categorySpend, budgetStatus, billsDueNext,
  goalProjection, sixMonthTrend, split5020,
} from './calc.js';
import { money, money0, pct, shortDate, monthName, monthShort, clamp } from './format.js';
import { barChart, donutChart, ringChart, miniBars } from './charts.js';

const TODAY = new Date(2026, 10, 26); // 26 November 2026
const NEEDS_CATS = ['housing', 'groceries', 'transport', 'utilities', 'health'];
const WANTS_CATS = ['dining', 'entertainment', 'clothing', 'kids', 'household'];

let state = loadState();
let editingId = null;
let txFilter = { category: 'all', month: 'all', query: '' };
let planner = { income: MONTHLY_INCOME, needsPct: 50, wantsPct: 30, savingsPct: 20 };

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function catName(id) {
  const cat = CATEGORIES.find(function (c) { return c.id === id; });
  return cat ? cat.name : id;
}

function catColor(id) {
  const cat = CATEGORIES.find(function (c) { return c.id === id; });
  return cat ? cat.color : '#6b6f66';
}

function monthOptions(selected) {
  const months = Array.from(new Set(state.transactions.map(function (tx) { return tx.date.slice(0, 7); }))).sort();
  return months.map(function (m) {
    return '<option value="' + m + '"' + (m === selected ? ' selected' : '') + '>' + esc(monthName(m)) + '</option>';
  }).join('');
}

function categoryOptions(selected, includeIncome) {
  let opts = '<option value="all">All categories</option>';
  if (includeIncome) opts += '<option value="income"' + (selected === 'income' ? ' selected' : '') + '>Income</option>';
  for (const cat of CATEGORIES) {
    opts += '<option value="' + cat.id + '"' + (cat.id === selected ? ' selected' : '') + '>' + esc(cat.name) + '</option>';
  }
  return opts;
}

function setActiveNav(route) {
  document.querySelectorAll('.site-nav a.nav-link').forEach(function (a) {
    a.classList.toggle('active', (a.getAttribute('data-route') || '') === route);
  });
}

// ---------- Dashboard ----------

function renderDashboard() {
  const totals = monthTotals(state.transactions, CURRENT_MONTH);
  const spent = categorySpend(state.transactions, CURRENT_MONTH);
  const incomeTx = state.transactions.filter(function (tx) { return tx.type === 'income' && tx.date.slice(0, 7) === CURRENT_MONTH; });
  const incomeNote = incomeTx.map(function (tx) { return esc(tx.merchant.split(' — ')[0]) + ' ' + money0(tx.amount); }).join(' + ');
  const budgets = budgetStatus(CATEGORIES.map(function (c) {
    return { id: c.id, name: c.name, budget: state.budgets[c.id] };
  }), spent);
  const totalBudget = budgets.reduce(function (s, b) { return s + b.budget; }, 0);
  const ringPct = totalBudget > 0 ? totals.spending / totalBudget : 0;

  const statCards =
    '<div class="stat-grid">' +
    '<div class="stat-card"><div class="stat-label">Income · Nov</div><div class="stat-value">' + money0(totals.income) + '</div><div class="stat-note">' + incomeNote + '</div></div>' +
    '<div class="stat-card"><div class="stat-label">Spending · Nov</div><div class="stat-value">' + money0(totals.spending) + '</div><div class="stat-note">' + money0(totalBudget) + ' budgeted across 10 envelopes</div></div>' +
    '<div class="stat-card"><div class="stat-label">Saved · Nov</div><div class="stat-value">' + money0(totals.saved) + '</div><div class="stat-note">Income minus spending</div></div>' +
    '<div class="stat-card"><div class="stat-label">Savings rate</div><div class="stat-value">' + pct(totals.rate) + '</div><div class="stat-note">Target: 20% under the 50/30/20 rule</div></div>' +
    '</div>';

  const top5 = budgets.slice().sort(function (a, b) { return b.spent - a.spent; }).slice(0, 5);
  const topRows = top5.map(function (b) {
    const w = clamp(b.pct * 100, 0, 100);
    return '<div class="cat-row"><span class="cat-name">' + esc(b.name) + '</span>' +
      '<span class="bar"><span class="bar-fill' + (b.over ? ' over' : '') + '" style="width:' + w.toFixed(0) + '%"></span></span>' +
      '<span class="cat-nums">' + money0(b.spent) + ' of ' + money0(b.budget) + ' · ' + pct(b.pct) + '</span></div>';
  }).join('');

  const upcoming = billsDueNext(BILLS, state.paidBills, TODAY, 7);
  const unpaidNov = BILLS.filter(function (bill) {
    return bill.dueDay <= 26 && !isBillPaid(state, bill.id, CURRENT_MONTH);
  });
  let upcomingHtml = '';
  if (upcoming.length === 0 && unpaidNov.length === 0) {
    upcomingHtml = '<li><span>No bills due in the next 7 days.</span><span class="amt badge badge-ok">All clear</span></li>';
  } else {
    upcomingHtml = upcoming.map(function (u) {
      const when = u.daysAway === 0 ? 'Today' : u.daysAway === 1 ? 'Tomorrow' : 'in ' + u.daysAway + ' days';
      return '<li><span>' + esc(u.bill.name) + ' — ' + esc(shortDate(u.dueDate)) + ' (' + when + ')</span>' +
        '<span class="amt">' + money0(u.bill.amount) + ' ' + (u.paid ? '<span class="badge badge-paid">Paid</span>' : '<span class="badge badge-due">Due</span>') + '</span></li>';
    }).join('') + unpaidNov.map(function (bill) {
      return '<li><span>' + esc(bill.name) + ' — due Nov ' + bill.dueDay + ' (unpaid)</span>' +
        '<span class="amt">' + money0(bill.amount) + ' <span class="badge badge-over">Overdue</span></span></li>';
    }).join('');
  }

  const recent = state.transactions.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.id < b.id ? 1 : -1;
  }).slice(0, 8);
  const recentRows = recent.map(function (tx) {
    const amt = tx.type === 'income'
      ? '<span class="money-pos">+' + money(tx.amount) + '</span>'
      : '<span class="money-neg">-' + money(tx.amount) + '</span>';
    return '<tr><td>' + esc(shortDate(tx.date)) + '</td><td>' + esc(tx.merchant) + '</td><td>' + esc(catName(tx.category)) + '</td><td class="num">' + amt + '</td></tr>';
  }).join('');

  const trend = sixMonthTrend(MONTHS);
  const bestMonth = trend.slice().sort(function (a, b) { return b.saved - a.saved; })[0];
  const worstMonth = trend.slice().sort(function (a, b) { return a.saved - b.saved; })[0];
  const overNames = budgets.filter(function (b) { return b.over; }).map(function (b) { return b.name; });
  const trendChart = miniBars(trend.map(function (m) { return m.saved; }), {
    title: 'Monthly savings, June to November 2026',
    labels: trend.map(function (m) { return monthShort(m.month); }),
    money: true,
  });

  return '<section class="page"><h1 class="page-title">November at a glance</h1>' +
    '<p class="page-sub">The Alvarez household — income, spending, bills and goals for ' + esc(monthName(CURRENT_MONTH)) + ', computed live from the ledger.</p>' +
    statCards +
    '<div class="two-col"><div class="card"><h2 class="card-title">Budget health</h2>' +
    '<div class="ring-wrap">' + ringChart(ringPct, {
      title: 'Share of the monthly budget spent',
      centerLabel: pct(ringPct), centerSub: 'of budget spent',
    }) +
    '<div><p><strong>' + money0(totals.spending) + '</strong> spent of <strong>' + money0(totalBudget) + '</strong> budgeted.</p>' +
    '<p class="muted">' + money0(Math.max(0, totalBudget - totals.spending)) + ' left across the envelopes. ' + (overNames.length ? overNames.join(' and ') + (overNames.length > 1 ? ' are' : ' is') + ' over budget.' : 'No envelope is over budget.') + '</p>' +
    '<p><a class="btn btn-ghost" href="#/budgets">See all budgets</a></p></div></div></div>' +
    '<div class="card"><h2 class="card-title">Where the money went — top 5</h2>' + topRows +
    '<p class="muted" style="margin-top:10px">Housing is the biggest envelope by far; groceries and transport follow.</p></div></div>' +
    '<div class="two-col"><div class="card"><h2 class="card-title">Upcoming bills — next 7 days</h2>' +
    '<ul class="upcoming-list">' + upcomingHtml + '</ul>' +
    '<p class="muted" style="margin-top:10px">Rent lands on Dec 1. Mark bills paid on the <a href="#/bills">Bills page</a>.</p></div>' +
    '<div class="card"><h2 class="card-title">Recent transactions</h2>' +
    '<table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>' + recentRows + '</tbody></table>' +
    '<p style="margin-top:10px"><a class="btn btn-ghost" href="#/transactions">Full ledger</a></p></div></div>' +
    '<div class="chart-box"><h2 class="card-title">Saved each month — Jun to Nov 2026</h2>' + trendChart +
    '<p class="muted">' + esc(monthName(bestMonth.month)) + ' was the best month (' + money0(bestMonth.saved) + ' saved); ' + esc(monthName(worstMonth.month)) + ' the weakest (' + money0(worstMonth.saved) + '). See <a href="#/reports">Reports</a> for the full breakdown.</p></div>' +
    '</section>';
}

// ---------- Transactions ----------

function filteredTransactions() {
  const q = txFilter.query.trim().toLowerCase();
  return state.transactions.filter(function (tx) {
    if (txFilter.category !== 'all' && tx.category !== txFilter.category) return false;
    if (txFilter.month !== 'all' && tx.date.slice(0, 7) !== txFilter.month) return false;
    if (q) {
      const hay = (tx.merchant + ' ' + (tx.note || '') + ' ' + catName(tx.category)).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }).sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.id < b.id ? -1 : 1;
  });
}

function renderTransactions() {
  const rows = filteredTransactions();
  let balance = 0;
  const body = rows.map(function (tx) {
    balance = Math.round((balance + (tx.type === 'income' ? tx.amount : -tx.amount)) * 100) / 100;
    const amt = tx.type === 'income'
      ? '<span class="money-pos">+' + money(tx.amount) + '</span>'
      : '<span class="money-neg">-' + money(tx.amount) + '</span>';
    return '<tr><td>' + esc(shortDate(tx.date)) + '</td><td>' + esc(tx.merchant) + '</td><td>' + esc(catName(tx.category)) + '</td><td>' + esc(tx.note || '') + '</td>' +
      '<td class="num">' + amt + '</td><td class="num">' + money(balance) + '</td>' +
      '<td><button class="btn btn-ghost" type="button" data-edit="' + esc(tx.id) + '">Edit</button> ' +
      '<button class="btn btn-danger" type="button" data-delete="' + esc(tx.id) + '">Delete</button></td></tr>';
  }).join('');
  const inc = sumOf(rows, 'income');
  const exp = sumOf(rows, 'expense');
  const editing = editingId ? state.transactions.find(function (tx) { return tx.id === editingId; }) : null;

  return '<section class="page"><h1 class="page-title">Transactions</h1>' +
    '<p class="page-sub">Every dollar in and out. The running balance starts at $0 and adds income, subtracts spending. Add, edit or delete — every page updates.</p>' +
    '<div class="card"><h2 class="card-title">' + (editing ? 'Edit transaction' : 'Add a transaction') + '</h2>' +
    '<form id="tx-form"><div class="form-grid">' +
    '<label>Date<input type="date" id="tx-date" value="' + (editing ? esc(editing.date) : '2026-11-26') + '" required></label>' +
    '<label>Type<select id="tx-type"><option value="expense"' + (!editing || editing.type === 'expense' ? ' selected' : '') + '>Expense</option>' +
    '<option value="income"' + (editing && editing.type === 'income' ? ' selected' : '') + '>Income</option></select></label>' +
    '<label>Category<select id="tx-category">' + categoryOptions(editing ? editing.category : 'groceries', true) + '</select></label>' +
    '<label>Merchant<input type="text" id="tx-merchant" placeholder="e.g. GreenMart" value="' + (editing ? esc(editing.merchant) : '') + '" required></label>' +
    '<label>Amount ($) <input type="number" id="tx-amount" min="0.01" step="0.01" placeholder="0.00" value="' + (editing ? editing.amount : '') + '" required></label>' +
    '<label>Note<input type="text" id="tx-note" placeholder="Optional note" value="' + (editing ? esc(editing.note || '') : '') + '"></label>' +
    '</div><p id="tx-error" class="money-neg" role="alert"></p>' +
    '<button class="btn btn-primary" type="submit">' + (editing ? 'Save changes' : 'Add transaction') + '</button> ' +
    (editing ? '<button class="btn btn-ghost" type="button" id="tx-cancel">Cancel</button>' : '') +
    '</form></div>' +
    '<div class="card"><div class="form-row">' +
    '<label>Category <select id="tx-filter-cat">' + categoryOptions(txFilter.category, true) + '</select></label>' +
    '<label>Month <select id="tx-filter-month"><option value="all">All months</option>' + monthOptions(txFilter.month) + '</select></label>' +
    '<label>Search <input type="search" id="tx-search" placeholder="Merchant or note…" value="' + esc(txFilter.query) + '"></label>' +
    '<span class="muted">Showing ' + rows.length + ' of ' + state.transactions.length + ' transactions</span>' +
    '</div>' +
    '<table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Note</th><th class="num">Amount</th><th class="num">Running balance</th><th>Actions</th></tr></thead>' +
    '<tbody>' + (body || '<tr><td colspan="7">No transactions match these filters.</td></tr>') + '</tbody>' +
    '<tfoot><tr><td colspan="4">Totals for the filtered list</td><td class="num"><span class="money-pos">+' + money(inc) + '</span> / <span class="money-neg">-' + money(exp) + '</span></td>' +
    '<td class="num">Net ' + money(inc - exp) + '</td><td></td></tr></tfoot></table></div></section>';
}

function sumOf(list, type) {
  return list.reduce(function (s, tx) { return s + (tx.type === type ? Number(tx.amount) || 0 : 0); }, 0);
}

function wireTransactions() {
  const form = document.getElementById('tx-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      const err = document.getElementById('tx-error');
      const amount = Number(document.getElementById('tx-amount').value);
      const merchant = document.getElementById('tx-merchant').value.trim();
      if (!(amount > 0)) { err.textContent = 'Amount must be more than $0.'; return; }
      if (!merchant) { err.textContent = 'Merchant cannot be empty.'; return; }
      const patch = {
        date: document.getElementById('tx-date').value || '2026-11-26',
        type: document.getElementById('tx-type').value,
        category: document.getElementById('tx-category').value,
        merchant: merchant,
        note: document.getElementById('tx-note').value.trim(),
        amount: amount,
      };
      if (editingId) {
        state = updateTransaction(state, editingId, patch);
        editingId = null;
      } else {
        state = addTransaction(state, patch);
      }
      render();
    });
  }
  const cancel = document.getElementById('tx-cancel');
  if (cancel) cancel.addEventListener('click', function () { editingId = null; render(); });
  const catSel = document.getElementById('tx-filter-cat');
  if (catSel) catSel.addEventListener('change', function () { txFilter.category = catSel.value; render(); });
  const monthSel = document.getElementById('tx-filter-month');
  if (monthSel) monthSel.addEventListener('change', function () { txFilter.month = monthSel.value; render(); });
  const search = document.getElementById('tx-search');
  if (search) search.addEventListener('input', function () { txFilter.query = search.value; renderTransactionsOnly(); });
  document.querySelectorAll('[data-edit]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      editingId = btn.getAttribute('data-edit');
      render();
      const f = document.getElementById('tx-form');
      if (f) f.scrollIntoView();
    });
  });
  document.querySelectorAll('[data-delete]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-delete');
      const tx = state.transactions.find(function (t) { return t.id === id; });
      if (tx && window.confirm('Delete "' + tx.merchant + ' — ' + money(tx.amount) + '"?')) {
        if (editingId === id) editingId = null;
        state = deleteTransaction(state, id);
        render();
      }
    });
  });
}

// Re-render the table area without losing focus in the search box.
function renderTransactionsOnly() {
  const app = document.getElementById('app');
  if (!app) return;
  const html = renderTransactions();
  app.innerHTML = html;
  wireTransactions();
  const search = document.getElementById('tx-search');
  if (search) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
}

// ---------- Budgets ----------

function renderBudgets() {
  const spent = categorySpend(state.transactions, CURRENT_MONTH);
  const budgets = budgetStatus(CATEGORIES.map(function (c) {
    return { id: c.id, name: c.name, budget: state.budgets[c.id] };
  }), spent);
  const totalBudget = budgets.reduce(function (s, b) { return s + b.budget; }, 0);
  const totalSpent = budgets.reduce(function (s, b) { return s + b.spent; }, 0);
  const cards = budgets.map(function (b) {
    const w = clamp(b.pct * 100, 0, 100);
    const rollover = !b.over && b.remaining > 0
      ? '<p class="muted">Unspent ' + money0(b.remaining) + ' rolls into December.</p>'
      : '';
    return '<div class="goal-card"><h3>' + esc(b.name) + ' ' + (b.over ? '<span class="badge badge-over">Over budget</span>' : '<span class="badge badge-ok">On track</span>') + '</h3>' +
      '<div class="bar"><span class="bar-fill' + (b.over ? ' over' : '') + '" style="width:' + w.toFixed(0) + '%"></span></div>' +
      '<p><strong>' + money0(b.spent) + '</strong> spent of <strong>' + money0(b.budget) + '</strong> budgeted · ' + pct(b.pct) + ' used · ' +
      (b.over ? '<span class="money-neg">' + money0(-b.remaining) + ' over</span>' : '<span class="money-pos">' + money0(b.remaining) + ' left</span>') + '</p>' +
      rollover +
      '<div class="form-row"><label>Monthly budget $<input type="number" id="budget-' + b.id + '" min="0" step="5" value="' + b.budget + '" style="width:110px"></label>' +
      '<button class="btn btn-primary" type="button" data-budget="' + b.id + '">Save</button></div></div>';
  }).join('');

  return '<section class="page"><h1 class="page-title">Budgets</h1>' +
    '<p class="page-sub">Ten envelopes for November. ' + money0(totalSpent) + ' spent of ' + money0(totalBudget) + ' budgeted — ' + pct(totalBudget > 0 ? totalSpent / totalBudget : 0) + ' of the plan used.</p>' +
    '<div class="card"><h2 class="card-title">How rollover works</h2>' +
    '<p>Money left in an envelope at the end of the month does not disappear — it rolls into December. Unspent grocery money rolls into December, so a light week becomes a bigger Thanksgiving shop. Over-budget envelopes are the ones to watch: Dining is ' + pct(budgets.find(function (b) { return b.id === 'dining'; }).pct) + ' of its envelope and Utilities ' + pct(budgets.find(function (b) { return b.id === 'utilities'; }).pct) + '.</p></div>' +
    '<div class="two-col">' + cards + '</div></section>';
}

function wireBudgets() {
  document.querySelectorAll('[data-budget]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-budget');
      const input = document.getElementById('budget-' + id);
      const value = Number(input.value);
      if (!(value >= 0)) return;
      state = setBudget(state, id, value);
      render();
    });
  });
}

// ---------- Bills ----------

function renderBills() {
  const total = BILLS.reduce(function (s, b) { return s + b.amount; }, 0);
  const rows = BILLS.slice().sort(function (a, b) { return a.dueDay - b.dueDay; }).map(function (bill) {
    const paid = isBillPaid(state, bill.id, CURRENT_MONTH);
    return '<tr><td>' + esc(bill.name) + '</td><td class="num">' + money(bill.amount) + '</td><td>Day ' + bill.dueDay + '</td><td>' + esc(catName(bill.category)) + '</td>' +
      '<td>' + (bill.autopay ? 'Yes' : 'No') + '</td><td>' + (paid ? '<span class="badge badge-paid">Paid</span>' : '<span class="badge badge-due">Due</span>') + '</td>' +
      '<td><button class="btn ' + (paid ? 'btn-ghost' : 'btn-primary') + '" type="button" data-bill="' + bill.id + '" data-month="' + CURRENT_MONTH + '">' + (paid ? 'Mark unpaid' : 'Mark paid') + '</button></td></tr>';
  }).join('');

  const strip = billsDueNext(BILLS, state.paidBills, TODAY, 30);
  const rentBill = BILLS.find(function (b) { return b.id === 'b01'; });
  const carBill = BILLS.find(function (b) { return b.id === 'b08'; });
  const stripHtml = strip.map(function (u) {
    const when = u.daysAway === 0 ? 'Today' : u.daysAway === 1 ? 'Tomorrow' : 'in ' + u.daysAway + ' days';
    return '<li><span>' + esc(shortDate(u.dueDate)) + ' — ' + esc(u.bill.name) + ' (' + when + ')</span>' +
      '<span class="amt">' + money0(u.bill.amount) + ' ' + (u.paid ? '<span class="badge badge-paid">Paid</span>' : '<span class="badge badge-due">Due</span>') + '</span></li>';
  }).join('');

  return '<section class="page"><h1 class="page-title">Bills</h1>' +
    '<p class="page-sub">Eight recurring bills, ' + money0(total) + ' a month. Tap “Mark paid” when a bill clears — the flag is saved and survives a reload.</p>' +
    '<div class="card"><h2 class="card-title">Monthly bills — November 2026</h2>' +
    '<table class="bill-table"><thead><tr><th>Bill</th><th class="num">Amount</th><th>Due</th><th>Category</th><th>Autopay</th><th>Status</th><th></th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
    '<tfoot><tr><td>Monthly bills total</td><td class="num">' + money(total) + '</td><td colspan="5"></td></tr></tfoot></table></div>' +
    '<div class="card"><h2 class="card-title">Next 30 days</h2>' +
    '<ul class="upcoming-list">' + stripHtml + '</ul>' +
    '<p class="muted" style="margin-top:10px">The strip runs from Nov 26 to Dec 26: Dec 1 ' + esc(rentBill.name) + ' (' + money0(rentBill.amount) + ') opens the month, and Dec 21 brings ' + esc(carBill.name.toLowerCase()) + ' (' + money0(carBill.amount) + ').</p></div></section>';
}

function wireBills() {
  document.querySelectorAll('[data-bill]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state = toggleBillPaid(state, btn.getAttribute('data-bill'), btn.getAttribute('data-month'));
      render();
    });
  });
}

// ---------- Goals ----------

function renderGoals() {
  const cards = GOALS.map(function (goal) {
    const saved = goalSaved(state, goal);
    const proj = goalProjection({ target: goal.target, saved: saved, monthly: goal.monthly, targetDate: goal.targetDate });
    const done = clamp(saved / goal.target, 0, 1);
    const status = proj.onTrack
      ? '<span class="badge badge-ok">On track</span>'
      : '<span class="badge badge-over">Behind</span>';
    const finish = proj.projectedDate
      ? 'Projected finish ' + esc(monthName(proj.projectedDate)) + ' — target ' + esc(monthName(goal.targetDate)) + '.'
      : 'No finish date at the current pace — needs ' + money0(proj.monthlyNeeded) + '/mo to hit the target on time.';
    return '<div class="goal-card"><h3>' + esc(goal.name) + ' ' + status + '</h3>' +
      '<div class="goal-bar"><span class="bar-fill" style="width:' + (done * 100).toFixed(0) + '%"></span></div>' +
      '<p><strong>' + money0(saved) + '</strong> saved of <strong>' + money0(goal.target) + '</strong> · ' + pct(done) + ' · ' + money0(proj.remaining) + ' to go.</p>' +
      '<p class="muted">' + money0(goal.monthly) + '/month planned. ' + finish + '</p>' +
      '<div class="form-row"><label>Add contribution $<input type="number" id="contrib-' + goal.id + '" min="1" step="5" placeholder="50" style="width:110px"></label>' +
      '<button class="btn btn-primary" type="button" data-goal="' + goal.id + '">Contribute</button></div></div>';
  }).join('');

  return '<section class="page"><h1 class="page-title">Savings goals</h1>' +
    '<p class="page-sub">Four goals, one household. Contributions add to the saved balance right away and the projected finish date moves with them. The college fund is honestly behind — it needs a bigger monthly contribution to hit June 2028.</p>' +
    '<div class="two-col">' + cards + '</div></section>';
}

function wireGoals() {
  document.querySelectorAll('[data-goal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const id = btn.getAttribute('data-goal');
      const input = document.getElementById('contrib-' + id);
      const value = Number(input.value);
      if (!(value > 0)) return;
      state = addContribution(state, id, value);
      render();
    });
  });
}

// ---------- Reports ----------

function renderReports() {
  const trend = sixMonthTrend(MONTHS);
  const chart = barChart(trend.map(function (m) {
    return { label: monthShort(m.month), income: m.income, spending: m.spending };
  }), { title: 'Income versus spending, June to November 2026', money: true });
  const spent = categorySpend(state.transactions, CURRENT_MONTH);
  const donutParts = CATEGORIES.map(function (c) {
    return { label: c.name, value: spent[c.id] || 0, color: c.color };
  }).filter(function (p) { return p.value > 0; });
  const totals = monthTotals(state.transactions, CURRENT_MONTH);
  const donut = donutChart(donutParts, {
    title: 'November spending by category',
    centerLabel: money0(totals.spending), centerSub: 'spent in Nov',
  });
  const legend = donutParts.map(function (p) {
    return '<span><span class="sw" style="background:' + p.color + '"></span>' + esc(p.label) + ' ' + money0(p.value) + '</span>';
  }).join('');

  const oct = MONTHS.find(function (m) { return m.month === '2026-10'; });
  const nov = MONTHS.find(function (m) { return m.month === '2026-11'; });
  const momSpend = oct && nov ? (nov.spending - oct.spending) / oct.spending : 0;
  const momInc = oct && nov ? (nov.income - oct.income) / oct.income : 0;

  const budgets = budgetStatus(CATEGORIES.map(function (c) {
    return { id: c.id, name: c.name, budget: state.budgets[c.id] };
  }), spent);
  const over = budgets.filter(function (b) { return b.over; }).sort(function (a, b) { return b.pct - a.pct; });
  const insights = over.map(function (b) {
    const count = state.transactions.filter(function (tx) {
      return tx.type === 'expense' && tx.category === b.id && tx.date.slice(0, 7) === CURRENT_MONTH;
    }).length;
    const overPct = Math.round((b.pct - 1) * 100);
    return '<li><span><strong>' + esc(b.name) + '</strong> ran ' + overPct + '% over budget — ' + count + ' ' + (count === 1 ? 'charge' : 'charges') + ' totalling ' + money0(b.spent) + ' vs a ' + money0(b.budget) + ' envelope.</span><span class="amt money-neg">' + money0(b.spent - b.budget) + ' over</span></li>';
  }).join('');
  const best = trend.slice().sort(function (a, b) { return b.saved - a.saved; })[0];
  const worst = trend.slice().sort(function (a, b) { return a.saved - b.saved; })[0];
  const topCat = budgets.slice().sort(function (a, b) { return b.spent - a.spent; })[0];

  return '<section class="page"><h1 class="page-title">Reports</h1>' +
    '<p class="page-sub">Six months of income and spending, where November went, and what to fix. Every figure is computed from the ledger — change a transaction and the charts move.</p>' +
    '<div class="chart-box"><h2 class="card-title">Income vs spending — Jun to Nov 2026</h2>' + chart +
    '<div class="legend"><span><span class="sw" style="background:#2e6b4f"></span>Income</span><span><span class="sw" style="background:#b97f24"></span>Spending</span></div></div>' +
    '<div class="two-col"><div class="chart-box"><h2 class="card-title">November spending by category</h2>' + donut +
    '<div class="legend">' + legend + '</div></div>' +
    '<div class="card"><h2 class="card-title">Month over month</h2>' +
    '<p>Spending in November was <strong>' + (momSpend < 0 ? 'down ' : 'up ') + pct(Math.abs(momSpend)) + '</strong> on October (' + money0(nov.spending) + ' vs ' + money0(oct.spending) + '). Income was ' + (momInc === 0 ? 'flat' : (momInc > 0 ? 'up ' : 'down ') + pct(Math.abs(momInc))) + ' month over month.</p>' +
    '<p><strong>Best month:</strong> ' + esc(monthName(best.month)) + ' — saved ' + money0(best.saved) + '.</p>' +
    '<p><strong>Worst month:</strong> ' + esc(monthName(worst.month)) + ' — saved ' + money0(worst.saved) + '.</p>' +
    '<p><strong>Biggest envelope:</strong> ' + esc(topCat.name) + ' at ' + money0(topCat.spent) + ' — ' + pct(topCat.spent / totals.spending) + ' of all November spending.</p></div></div>' +
    '<div class="card"><h2 class="card-title">Top-spending insights</h2>' +
    '<ul class="insight-list">' + insights +
    '<li><span><strong>Groceries</strong> came in under budget — ' + money0(budgets.find(function (b) { return b.id === 'groceries'; }).remaining) + ' unspent, and it rolls into December.</span><span class="amt money-pos">' + money0(budgets.find(function (b) { return b.id === 'groceries'; }).remaining) + ' left</span></li>' +
    '<li><span><strong>Savings rate</strong> is ' + pct(totals.rate) + ' in November, well above the 20% rule — the household saved ' + money0(totals.saved) + ' this month.</span><span class="amt money-pos">' + money0(totals.saved) + ' saved</span></li></ul></div>' +
    '</section>';
}

// ---------- Planner ----------

function plannerNeedsWants() {
  const spent = categorySpend(state.transactions, CURRENT_MONTH);
  const needs = NEEDS_CATS.reduce(function (s, id) { return s + (spent[id] || 0); }, 0);
  const wants = WANTS_CATS.reduce(function (s, id) { return s + (spent[id] || 0); }, 0);
  return { needs: needs, wants: wants };
}

function renderPlanner() {
  const totals = monthTotals(state.transactions, CURRENT_MONTH);
  const actual = plannerNeedsWants();
  const spentByCat = categorySpend(state.transactions, CURRENT_MONTH);
  const housingSpent = spentByCat.housing || 0;
  const split = split5020(planner.income, totals.spending, actual.needs, actual.wants);
  const targetNeeds = Math.round(planner.income * planner.needsPct / 100);
  const targetWants = Math.round(planner.income * planner.wantsPct / 100);
  const targetSavings = Math.round(planner.income * planner.savingsPct / 100);
  const sumPct = planner.needsPct + planner.wantsPct + planner.savingsPct;
  const verdictClass = split.verdict.indexOf('On track') === 0 ? 'verdict verdict-good' : 'verdict verdict-warn';

  function splitRow(label, target, actualVal, targetPct) {
    const diff = actualVal - target;
    const note = diff > 0
      ? '<span class="money-neg">' + money0(diff) + ' over target</span>'
      : '<span class="money-pos">' + money0(-diff) + ' under target</span>';
    return '<div class="cat-row"><span class="cat-name">' + label + ' (' + targetPct + '%)</span>' +
      '<span class="bar"><span class="bar-fill" style="width:' + clamp(actualVal / Math.max(1, target) * 100, 0, 100).toFixed(0) + '%"></span></span>' +
      '<span class="cat-nums">Target ' + money0(target) + ' · actual ' + money0(actualVal) + ' · ' + note + '</span></div>';
  }

  return '<section class="page"><h1 class="page-title">50/30/20 planner</h1>' +
    '<p class="page-sub">The classic rule: 50% of income for needs, 30% for wants, 20% for savings. Move the sliders to set your own targets — the split recomputes live against what the household actually spent in November.</p>' +
    '<div class="planner-grid"><div class="card"><h2 class="card-title">Your plan</h2>' +
    '<div class="form-row"><label>Monthly income $<input type="number" id="pl-income" min="0" step="50" value="' + planner.income + '" style="width:140px"></label></div>' +
    '<div class="slider-row"><label>Needs <output id="pl-needs-out">' + planner.needsPct + '% · ' + money0(targetNeeds) + '</output></label>' +
    '<input type="range" id="pl-needs" min="0" max="100" value="' + planner.needsPct + '" aria-label="Needs percent"></div>' +
    '<div class="slider-row"><label>Wants <output id="pl-wants-out">' + planner.wantsPct + '% · ' + money0(targetWants) + '</output></label>' +
    '<input type="range" id="pl-wants" min="0" max="100" value="' + planner.wantsPct + '" aria-label="Wants percent"></div>' +
    '<div class="slider-row"><label>Savings <output id="pl-savings-out">' + planner.savingsPct + '% · ' + money0(targetSavings) + '</output></label>' +
    '<input type="range" id="pl-savings" min="0" max="100" value="' + planner.savingsPct + '" aria-label="Savings percent"></div>' +
    '<p class="muted">Your targets add up to ' + sumPct + '%' + (sumPct !== 100 ? ' — the rule adds up to 100%.' : ' of income.') + '</p>' +
    '<p class="muted">Rule targets at this income: needs ' + money0(split.needs) + ', wants ' + money0(split.wants) + ', savings ' + money0(split.savings) + '.</p></div>' +
    '<div class="card"><h2 class="card-title">Plan vs actual — November</h2>' +
    splitRow('Needs', targetNeeds, split.actualNeeds, planner.needsPct) +
    splitRow('Wants', targetWants, split.actualWants, planner.wantsPct) +
    splitRow('Savings', targetSavings, split.actualSavings, planner.savingsPct) +
    '<p class="muted">Actual needs = housing + groceries + transport + utilities + health (' + money0(actual.needs) + '). Actual wants = dining + entertainment + clothing + kids + household (' + money0(actual.wants) + '). Actual savings = income minus spending (' + money0(split.actualSavings) + ').</p>' +
    '<div class="' + verdictClass + '">' + esc(split.verdict) + '</div></div></div>' +
    '<div class="card"><h2 class="card-title">How to read this</h2>' +
    '<p>Needs at ' + money0(actual.needs) + ' are ' + pct(actual.needs / planner.income) + ' of income — above the 50% line, mostly because rent is ' + money0(housingSpent) + '. Wants are low at ' + money0(actual.wants) + ', so the household still saves ' + money0(split.actualSavings) + ' a month. The fix is not cutting fun — it is the two over-budget envelopes, Dining and Utilities.</p></div></section>';
}

function wirePlanner() {
  const income = document.getElementById('pl-income');
  if (income) income.addEventListener('input', function () {
    planner.income = Math.max(0, Number(income.value) || 0);
    renderPlannerOnly();
  });
  [['pl-needs', 'needsPct'], ['pl-wants', 'wantsPct'], ['pl-savings', 'savingsPct']].forEach(function (pair) {
    const el = document.getElementById(pair[0]);
    if (el) el.addEventListener('input', function () {
      planner[pair[1]] = Number(el.value) || 0;
      renderPlannerOnly();
    });
  });
}

// Re-render the planner page without losing the slider being dragged.
function renderPlannerOnly() {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = renderPlanner();
  wirePlanner();
}

// ---------- Router ----------

const PAGES = {
  '': { html: renderDashboard, wire: null },
  transactions: { html: renderTransactions, wire: wireTransactions },
  budgets: { html: renderBudgets, wire: wireBudgets },
  bills: { html: renderBills, wire: wireBills },
  goals: { html: renderGoals, wire: wireGoals },
  reports: { html: renderReports, wire: null },
  planner: { html: renderPlanner, wire: wirePlanner },
};

export function render() {
  state = loadState();
  const raw = (window.location.hash || '#/').replace(/^#\/?/, '');
  const route = raw.split('/')[0];
  const page = PAGES[route] || PAGES[''];
  setActiveNav(PAGES[route] ? route : '');
  const app = document.getElementById('app');
  if (app) app.innerHTML = page.html();
  if (page.wire) page.wire();
  window.scrollTo(0, 0);
}
