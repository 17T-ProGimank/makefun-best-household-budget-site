// store.js — state + localStorage for The Family Ledger.
//
// State shape:
//   {
//     transactions: [...],                 // full ledger (seeded from data.js)
//     budgets: { housing: 1400, ... },     // per-category monthly budget, editable
//     paidBills: { 'b03|2026-11': true },  // paid flags keyed by bill + month
//     goalExtra: { g01: 150, ... },        // extra contributions added on top of seed `saved`
//     month: '2026-11',                   // the month currently on screen
//   }
//
// Convention: every mutating function takes the current state, returns a
// NEW state object (copies are shallow, with fresh copies of the piece
// that changed), and saves the new state to localStorage before returning
// it. Callers keep the returned state and re-render from it. Nothing in
// here touches the DOM.
//
// Storage key: 'family-ledger-v1'. On first run the seed from data.js is
// used and immediately saved, so a later visit finds the same ledger.

import {
  CATEGORIES,
  TRANSACTIONS,
  BILLS,
  GOALS,
  CURRENT_MONTH,
} from './data.js';

export const STORAGE_KEY = 'family-ledger-v1';

// Build the fresh seed state from data.js. `budgets` starts as a copy of
// the category budgets so edits never mutate the seed constants.
export function seedState() {
  const budgets = {};
  for (const cat of CATEGORIES) budgets[cat.id] = cat.budget;
  return {
    transactions: TRANSACTIONS.map((tx) => ({ ...tx })),
    budgets,
    paidBills: {},
    goalExtra: {},
    month: CURRENT_MONTH,
  };
}

// Read the saved state, or seed + save a fresh one on first run.
// A stored value that fails to parse (or is missing pieces) falls back
// to the seed, merged with whatever valid pieces were stored.
export function loadState() {
  const seed = seedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      saveState(seed);
      return seed;
    }
    const stored = JSON.parse(raw);
    if (!stored || typeof stored !== 'object') return seed;
    return {
      transactions: Array.isArray(stored.transactions) && stored.transactions.length
        ? stored.transactions
        : seed.transactions,
      budgets: { ...seed.budgets, ...(stored.budgets || {}) },
      paidBills: stored.paidBills || {},
      goalExtra: stored.goalExtra || {},
      month: typeof stored.month === 'string' ? stored.month : seed.month,
    };
  } catch (err) {
    return seed;
  }
}

// Persist the state. Returns the state unchanged so it can be chained.
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Storage full or unavailable (private mode): the in-memory state
    // still works for the session, it just will not survive a reload.
  }
  return state;
}

// Next free transaction id: 't' + zero-padded number above the highest
// numeric id already in the ledger (t001/t002 are income, e001.. are
// expenses, so the counter runs over every id's digits).
export function nextTransactionId(state) {
  let max = 0;
  for (const tx of state.transactions) {
    const n = Number(String(tx.id).replace(/\D/g, ''));
    if (n > max) max = n;
  }
  return 't' + String(max + 1).padStart(3, '0');
}

// Add a transaction. `tx` needs date, type, category, merchant and
// amount; note is optional and id is assigned here. Returns new state.
export function addTransaction(state, tx) {
  const clean = {
    id: nextTransactionId(state),
    date: String(tx.date),
    type: tx.type === 'income' ? 'income' : 'expense',
    category: String(tx.category),
    merchant: String(tx.merchant || '').trim() || 'Untitled',
    note: String(tx.note || '').trim(),
    amount: Math.round((Number(tx.amount) || 0) * 100) / 100,
  };
  const next = { ...state, transactions: [...state.transactions, clean] };
  return saveState(next);
}

// Change one transaction's fields (amount, date, merchant, note,
// category, type). Unknown ids leave the state untouched.
export function updateTransaction(state, id, patch) {
  const next = {
    ...state,
    transactions: state.transactions.map((tx) => {
      if (tx.id !== id) return tx;
      const merged = { ...tx, ...patch };
      if (patch.amount !== undefined) {
        merged.amount = Math.round((Number(patch.amount) || 0) * 100) / 100;
      }
      return merged;
    }),
  };
  return saveState(next);
}

// Remove a transaction by id. Unknown ids leave the state untouched.
export function deleteTransaction(state, id) {
  const next = {
    ...state,
    transactions: state.transactions.filter((tx) => tx.id !== id),
  };
  return saveState(next);
}

// Set one category's monthly budget (whole dollars, never below 0).
// Unknown category ids leave the state untouched.
export function setBudget(state, categoryId, amount) {
  if (!(categoryId in state.budgets)) return state;
  const next = {
    ...state,
    budgets: {
      ...state.budgets,
      [categoryId]: Math.max(0, Math.round(Number(amount) || 0)),
    },
  };
  return saveState(next);
}

// Mark a bill paid (or unpaid) for a given month. `monthKey` is
// 'YYYY-MM'. The paid set is keyed 'billId|YYYY-MM' so each month's
// flags stay independent.
export function toggleBillPaid(state, billId, monthKey) {
  const key = billId + '|' + monthKey;
  const paidBills = { ...state.paidBills };
  if (paidBills[key]) delete paidBills[key];
  else paidBills[key] = true;
  return saveState({ ...state, paidBills });
}

// True when the bill is marked paid for that month.
export function isBillPaid(state, billId, monthKey) {
  return !!(state.paidBills && state.paidBills[billId + '|' + monthKey]);
}

// Add a contribution to a savings goal (dollars, must be positive).
// Stored as extra on top of the seed `saved` in data.js, so the seed
// figures in methodology.md stay reproducible.
export function addContribution(state, goalId, amount) {
  const value = Math.round((Number(amount) || 0) * 100) / 100;
  if (value <= 0) return state;
  const goalExtra = { ...state.goalExtra };
  goalExtra[goalId] = Math.round(((goalExtra[goalId] || 0) + value) * 100) / 100;
  return saveState({ ...state, goalExtra });
}

// Current saved balance for a goal: seed saved + any contributions.
export function goalSaved(state, goal) {
  return Math.round(((goal.saved || 0) + (state.goalExtra[goal.id] || 0)) * 100) / 100;
}

// Switch the on-screen month (e.g. '2026-10'). The ledger keeps every
// month's transactions, so switching only changes what is displayed.
export function setMonth(state, monthKey) {
  return saveState({ ...state, month: monthKey });
}

// Wipe all local edits and go back to the seed data. Returns the fresh
// seed state (and saves it, so the wipe survives a reload).
export function resetState() {
  const seed = seedState();
  return saveState(seed);
}

// Helpers the views need but that do not belong in calc.js because they
// are about the stored state, not pure math.
export function monthKeyOf(dateStr) {
  return String(dateStr).slice(0, 7);
}

export { BILLS, GOALS };
