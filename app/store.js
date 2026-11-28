// store.js — state, localStorage load/save, add/edit/delete, month helpers,
// debts, subscriptions, export/import. Imports data.js only. No DOM.
// Every mutator takes state, returns a NEW state, and saves.

import {
  CATEGORIES,
  TRANSACTIONS,
  BILLS,
  GOALS,
  DEBTS,
  SUBSCRIPTIONS,
  CURRENT_MONTH,
} from './data.js';

export const STORAGE_KEY = 'family-ledger-v1';

// Re-exported for views that need the seed tables.
export { BILLS, GOALS, SUBSCRIPTIONS };

function cloneTx(tx) {
  return { ...tx };
}

function cloneDebt(debt) {
  return { ...debt };
}

function budgetsFromCategories() {
  const budgets = {};
  for (const cat of CATEGORIES) budgets[cat.id] = cat.budget;
  return budgets;
}

export function seedState() {
  return {
    transactions: TRANSACTIONS.map(cloneTx),
    budgets: budgetsFromCategories(),
    paidBills: { 'b03|2026-11': true },
    goalExtra: { g01: 150 },
    debts: DEBTS.map(cloneDebt),
    month: CURRENT_MONTH,
    cancelledSubs: {},
  };
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function validTransaction(tx) {
  return (
    isPlainObject(tx) &&
    typeof tx.date === 'string' &&
    (tx.type === 'income' || tx.type === 'expense') &&
    typeof tx.category === 'string' &&
    typeof tx.amount === 'number' &&
    Number.isFinite(tx.amount)
  );
}

function validDebt(d) {
  return (
    isPlainObject(d) &&
    typeof d.name === 'string' &&
    typeof d.balance === 'number' && Number.isFinite(d.balance) && d.balance >= 0 &&
    typeof d.apr === 'number' && Number.isFinite(d.apr) && d.apr >= 0 &&
    typeof d.minimum === 'number' && Number.isFinite(d.minimum) && d.minimum >= 0
  );
}

function validBudgets(b) {
  if (!isPlainObject(b)) return false;
  return Object.values(b).every(
    (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0,
  );
}

// Merge a stored state over the seed, replacing any missing/invalid piece.
function mergeState(stored) {
  const seed = seedState();
  if (!isPlainObject(stored)) return seed;
  const out = { ...seed };
  if (Array.isArray(stored.transactions) && stored.transactions.every(validTransaction)) {
    out.transactions = stored.transactions.map(cloneTx);
  }
  if (validBudgets(stored.budgets)) {
    out.budgets = { ...seed.budgets, ...stored.budgets };
  }
  if (isPlainObject(stored.paidBills)) out.paidBills = { ...stored.paidBills };
  if (isPlainObject(stored.goalExtra)) out.goalExtra = { ...stored.goalExtra };
  if (Array.isArray(stored.debts) && stored.debts.every(validDebt)) {
    out.debts = stored.debts.map(cloneDebt);
  }
  if (typeof stored.month === 'string' && /^\d{4}-\d{2}$/.test(stored.month)) {
    out.month = stored.month;
  }
  if (isPlainObject(stored.cancelledSubs)) {
    out.cancelledSubs = { ...stored.cancelledSubs };
  }
  return out;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = seedState();
      saveState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    const state = mergeState(parsed);
    saveState(state);
    return state;
  } catch (err) {
    const seed = seedState();
    try { saveState(seed); } catch (e) { /* storage unavailable */ }
    return seed;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage full or unavailable — state still returned unchanged.
  }
  return state;
}

// ---------------------------------------------------------------------------
// Transactions

export function nextTransactionId(state) {
  let max = 0;
  for (const tx of state.transactions || []) {
    const num = parseInt(String(tx.id).replace(/^\D+/, ''), 10);
    if (Number.isFinite(num) && num > max) max = num;
  }
  return 'e' + String(max + 1).padStart(3, '0');
}

export function addTransaction(state, tx) {
  const entry = { ...tx, id: tx.id || nextTransactionId(state) };
  const next = { ...state, transactions: [...state.transactions, entry] };
  return saveState(next);
}

export function updateTransaction(state, id, patch) {
  const next = {
    ...state,
    transactions: state.transactions.map((tx) =>
      (tx.id === id ? { ...tx, ...patch, id: tx.id } : tx),
    ),
  };
  return saveState(next);
}

export function deleteTransaction(state, id) {
  const next = {
    ...state,
    transactions: state.transactions.filter((tx) => tx.id !== id),
  };
  return saveState(next);
}

// ---------------------------------------------------------------------------
// Budgets

export function setBudget(state, categoryId, amount) {
  const dollars = Math.max(0, Math.floor(Number(amount) || 0));
  const next = {
    ...state,
    budgets: { ...state.budgets, [categoryId]: dollars },
  };
  return saveState(next);
}

// ---------------------------------------------------------------------------
// Bills

export function toggleBillPaid(state, billId, monthKey) {
  const key = billId + '|' + monthKey;
  const paidBills = { ...state.paidBills };
  if (paidBills[key]) delete paidBills[key];
  else paidBills[key] = true;
  return saveState({ ...state, paidBills });
}

export function isBillPaid(state, billId, monthKey) {
  return !!(state.paidBills && state.paidBills[billId + '|' + monthKey]);
}

// ---------------------------------------------------------------------------
// Goals

export function addContribution(state, goalId, amount) {
  const value = Number(amount) || 0;
  if (value <= 0) return state;
  const goalExtra = { ...state.goalExtra };
  goalExtra[goalId] = (goalExtra[goalId] || 0) + value;
  return saveState({ ...state, goalExtra });
}

export function goalSaved(state, goal) {
  return (Number(goal.saved) || 0) + ((state.goalExtra && state.goalExtra[goal.id]) || 0);
}

// ---------------------------------------------------------------------------
// Subscriptions (round 3)

export function toggleSubscription(state, subId) {
  const cancelledSubs = { ...(state.cancelledSubs || {}) };
  if (cancelledSubs[subId]) delete cancelledSubs[subId];
  else cancelledSubs[subId] = true;
  return saveState({ ...state, cancelledSubs });
}

// ---------------------------------------------------------------------------
// Month

export function setMonth(state, monthKey) {
  return saveState({ ...state, month: monthKey });
}

export function resetState() {
  const seed = seedState();
  return saveState(seed);
}

export function monthKeyOf(dateStr) {
  return String(dateStr).slice(0, 7);
}

// ---------------------------------------------------------------------------
// Debts

function nextDebtId(state) {
  let max = 0;
  for (const d of state.debts || []) {
    const num = parseInt(String(d.id).replace(/^\D+/, ''), 10);
    if (Number.isFinite(num) && num > max) max = num;
  }
  return 'd' + String(max + 1).padStart(2, '0');
}

export function addDebt(state, debt) {
  const entry = { ...debt, id: debt.id || nextDebtId(state) };
  const next = { ...state, debts: [...state.debts, entry] };
  return saveState(next);
}

export function updateDebt(state, id, patch) {
  const next = {
    ...state,
    debts: state.debts.map((d) =>
      (d.id === id ? { ...d, ...patch, id: d.id } : d),
    ),
  };
  return saveState(next);
}

export function deleteDebt(state, id) {
  const next = { ...state, debts: state.debts.filter((d) => d.id !== id) };
  return saveState(next);
}

// ---------------------------------------------------------------------------
// Export / import

export function exportLedger(state) {
  return JSON.stringify({
    version: 3,
    exportedAt: new Date().toISOString(),
    transactions: state.transactions,
    budgets: state.budgets,
    paidBills: state.paidBills,
    goalExtra: state.goalExtra,
    debts: state.debts,
    month: state.month,
    cancelledSubs: state.cancelledSubs || {},
  });
}

export function importLedger(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    if (!isPlainObject(parsed)) {
      return { ok: false, error: 'Not a ledger file: expected a JSON object.' };
    }
    if (parsed.version !== 2 && parsed.version !== 3) {
      return { ok: false, error: 'Unsupported ledger version: expected 2 or 3.' };
    }
    if (!Array.isArray(parsed.transactions) || !parsed.transactions.every(validTransaction)) {
      return { ok: false, error: 'Invalid transactions: each needs date, type, category and amount.' };
    }
    if (!validBudgets(parsed.budgets)) {
      return { ok: false, error: 'Invalid budgets: expected an object of whole-dollar amounts.' };
    }
    if (parsed.debts !== undefined) {
      if (!Array.isArray(parsed.debts) || !parsed.debts.every(validDebt)) {
        return { ok: false, error: 'Invalid debts: each needs name, balance, apr and minimum (numbers ≥ 0).' };
      }
    }
    if (parsed.cancelledSubs !== undefined && !isPlainObject(parsed.cancelledSubs)) {
      return { ok: false, error: 'Invalid cancelledSubs: expected an object.' };
    }
    const seed = seedState();
    const state = {
      transactions: parsed.transactions.map(cloneTx),
      budgets: { ...seed.budgets, ...parsed.budgets },
      paidBills: isPlainObject(parsed.paidBills) ? { ...parsed.paidBills } : seed.paidBills,
      goalExtra: isPlainObject(parsed.goalExtra) ? { ...parsed.goalExtra } : seed.goalExtra,
      debts: parsed.debts !== undefined ? parsed.debts.map(cloneDebt) : seed.debts,
      month: (typeof parsed.month === 'string' && /^\d{4}-\d{2}$/.test(parsed.month))
        ? parsed.month
        : seed.month,
      cancelledSubs: isPlainObject(parsed.cancelledSubs) ? { ...parsed.cancelledSubs } : {},
    };
    saveState(state);
    return { ok: true, state };
  } catch (err) {
    return { ok: false, error: 'Could not read that file: ' + (err && err.message ? err.message : 'invalid JSON') };
  }
}
