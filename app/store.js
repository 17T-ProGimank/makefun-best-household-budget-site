import { CATEGORIES, TRANSACTIONS, BILLS, GOALS, DEBTS, CURRENT_MONTH } from './data.js';

export { BILLS, GOALS };

export const STORAGE_KEY = 'family-ledger-v1';

function getStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  } catch (_e) {
    return null;
  }
  return null;
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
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
    tx.category.length > 0 &&
    typeof tx.amount === 'number' &&
    Number.isFinite(tx.amount)
  );
}

function validDebt(d) {
  return (
    isPlainObject(d) &&
    typeof d.name === 'string' &&
    d.name.length > 0 &&
    typeof d.balance === 'number' &&
    Number.isFinite(d.balance) &&
    d.balance >= 0 &&
    typeof d.apr === 'number' &&
    Number.isFinite(d.apr) &&
    d.apr >= 0 &&
    typeof d.minimum === 'number' &&
    Number.isFinite(d.minimum) &&
    d.minimum >= 0
  );
}

export function seedState() {
  const budgets = {};
  for (const cat of CATEGORIES) budgets[cat.id] = cat.budget;
  return {
    transactions: clone(TRANSACTIONS),
    budgets,
    paidBills: {},
    goalExtra: {},
    debts: clone(DEBTS),
    month: CURRENT_MONTH,
  };
}

export function loadState() {
  const seed = seedState();
  const storage = getStorage();
  if (!storage) return seed;
  let raw = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch (_e) {
    return seed;
  }
  if (!raw) {
    saveState(seed);
    return seed;
  }
  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (_e) {
    saveState(seed);
    return seed;
  }
  if (!isPlainObject(parsed)) {
    saveState(seed);
    return seed;
  }
  const state = seed;
  if (Array.isArray(parsed.transactions) && parsed.transactions.length > 0 && parsed.transactions.every(validTransaction)) {
    state.transactions = clone(parsed.transactions);
  }
  if (isPlainObject(parsed.budgets)) {
    for (const cat of CATEGORIES) {
      const v = parsed.budgets[cat.id];
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) state.budgets[cat.id] = Math.round(v);
    }
  }
  if (isPlainObject(parsed.paidBills)) {
    state.paidBills = clone(parsed.paidBills);
  }
  if (isPlainObject(parsed.goalExtra)) {
    const extra = {};
    for (const [k, v] of Object.entries(parsed.goalExtra)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) extra[k] = v;
    }
    state.goalExtra = extra;
  }
  if (Array.isArray(parsed.debts) && parsed.debts.every(validDebt)) {
    state.debts = clone(parsed.debts);
  }
  if (typeof parsed.month === 'string' && /^\d{4}-\d{2}$/.test(parsed.month)) {
    state.month = parsed.month;
  }
  return state;
}

export function saveState(state) {
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_e) {
      // Storage full / unavailable: state is still returned unchanged.
    }
  }
  return state;
}

export function nextTransactionId(state) {
  let max = 0;
  for (const tx of state.transactions || []) {
    if (!tx || typeof tx.id !== 'string') continue;
    if (!tx.id.startsWith('e')) continue;
    const n = parseInt(tx.id.slice(1), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return 'e' + String(max + 1).padStart(3, '0');
}

function nextIncomeId(state) {
  let max = 0;
  for (const tx of state.transactions || []) {
    if (!tx || typeof tx.id !== 'string') continue;
    if (!tx.id.startsWith('t')) continue;
    const n = parseInt(tx.id.slice(1), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return 't' + String(max + 1).padStart(3, '0');
}

function nextDebtId(state) {
  let max = 0;
  for (const d of state.debts || []) {
    if (!d || typeof d.id !== 'string') continue;
    const n = parseInt(d.id.replace(/^\D+/, ''), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return 'd' + String(max + 1).padStart(2, '0');
}

export function addTransaction(state, tx) {
  const next = clone(state);
  const row = clone(tx || {});
  if (!row.id) {
    row.id = row.type === 'income' ? nextIncomeId(state) : nextTransactionId(state);
  }
  if (typeof row.amount === 'string') row.amount = Number(row.amount);
  next.transactions = [...next.transactions, row];
  return saveState(next);
}

export function updateTransaction(state, id, patch) {
  const next = clone(state);
  next.transactions = next.transactions.map((tx) => (tx.id === id ? { ...tx, ...clone(patch || {}), id } : tx));
  return saveState(next);
}

export function deleteTransaction(state, id) {
  const next = clone(state);
  next.transactions = next.transactions.filter((tx) => tx.id !== id);
  return saveState(next);
}

export function setBudget(state, categoryId, amount) {
  const next = clone(state);
  const v = Math.max(0, Math.round(Number(amount) || 0));
  next.budgets = { ...next.budgets, [categoryId]: v };
  return saveState(next);
}

export function toggleBillPaid(state, billId, monthKey) {
  const next = clone(state);
  const key = billId + '|' + monthKey;
  if (next.paidBills[key]) delete next.paidBills[key];
  else next.paidBills[key] = true;
  return saveState(next);
}

export function isBillPaid(state, billId, monthKey) {
  return Boolean(state.paidBills && state.paidBills[billId + '|' + monthKey]);
}

export function addContribution(state, goalId, amount) {
  const v = Number(amount) || 0;
  if (v <= 0) return state;
  const next = clone(state);
  next.goalExtra = { ...next.goalExtra };
  next.goalExtra[goalId] = Math.round(((Number(next.goalExtra[goalId]) || 0) + v) * 100) / 100;
  return saveState(next);
}

export function goalSaved(state, goal) {
  const extra = (state.goalExtra && Number(state.goalExtra[goal.id])) || 0;
  return Math.round(((Number(goal.saved) || 0) + extra) * 100) / 100;
}

export function setMonth(state, monthKey) {
  const next = clone(state);
  next.month = monthKey;
  return saveState(next);
}

export function resetState() {
  const seed = seedState();
  return saveState(seed);
}

export function monthKeyOf(dateStr) {
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}/.test(dateStr)) return dateStr.slice(0, 7);
  return CURRENT_MONTH;
}

export function addDebt(state, debt) {
  const next = clone(state);
  const row = clone(debt || {});
  if (!row.id) row.id = nextDebtId(state);
  row.name = String(row.name || 'Debt');
  row.balance = Math.max(0, Number(row.balance) || 0);
  row.apr = Math.max(0, Number(row.apr) || 0);
  row.minimum = Math.max(0, Number(row.minimum) || 0);
  next.debts = [...(next.debts || []), row];
  return saveState(next);
}

export function updateDebt(state, id, patch) {
  const next = clone(state);
  next.debts = (next.debts || []).map((d) => {
    if (d.id !== id) return d;
    const merged = { ...d, ...clone(patch || {}), id };
    if (merged.balance !== undefined) merged.balance = Math.max(0, Number(merged.balance) || 0);
    if (merged.apr !== undefined) merged.apr = Math.max(0, Number(merged.apr) || 0);
    if (merged.minimum !== undefined) merged.minimum = Math.max(0, Number(merged.minimum) || 0);
    return merged;
  });
  return saveState(next);
}

export function deleteDebt(state, id) {
  const next = clone(state);
  next.debts = (next.debts || []).filter((d) => d.id !== id);
  return saveState(next);
}

export function exportLedger(state) {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      transactions: state.transactions,
      budgets: state.budgets,
      paidBills: state.paidBills,
      goalExtra: state.goalExtra,
      debts: state.debts,
      month: state.month,
    },
    null,
    2,
  );
}

export function importLedger(jsonText) {
  try {
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_e) {
      return { ok: false, error: 'Not valid JSON.' };
    }
    if (!isPlainObject(parsed)) return { ok: false, error: 'Ledger must be a JSON object.' };
    if (!Array.isArray(parsed.transactions)) return { ok: false, error: 'Ledger is missing a transactions array.' };
    for (const tx of parsed.transactions) {
      if (!validTransaction(tx)) {
        return { ok: false, error: 'A transaction is missing date, type, category or a numeric amount.' };
      }
    }
    if (parsed.budgets !== undefined && !isPlainObject(parsed.budgets)) {
      return { ok: false, error: 'Budgets must be an object.' };
    }
    if (parsed.debts !== undefined) {
      if (!Array.isArray(parsed.debts)) return { ok: false, error: 'Debts must be an array.' };
      for (const d of parsed.debts) {
        if (!validDebt(d)) {
          return { ok: false, error: 'A debt is missing a name or a numeric balance, APR or minimum (all >= 0).' };
        }
      }
    }
    const seed = seedState();
    const state = seed;
    state.transactions = clone(parsed.transactions);
    if (isPlainObject(parsed.budgets)) {
      for (const cat of CATEGORIES) {
        const v = parsed.budgets[cat.id];
        if (typeof v === 'number' && Number.isFinite(v) && v >= 0) state.budgets[cat.id] = Math.round(v);
      }
    }
    if (isPlainObject(parsed.paidBills)) state.paidBills = clone(parsed.paidBills);
    if (isPlainObject(parsed.goalExtra)) {
      const extra = {};
      for (const [k, v] of Object.entries(parsed.goalExtra)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) extra[k] = v;
      }
      state.goalExtra = extra;
    }
    if (Array.isArray(parsed.debts) && parsed.debts.length > 0) state.debts = clone(parsed.debts);
    if (typeof parsed.month === 'string' && /^\d{4}-\d{2}$/.test(parsed.month)) state.month = parsed.month;
    saveState(state);
    return { ok: true, state };
  } catch (e) {
    return { ok: false, error: 'Could not import ledger: ' + (e && e.message ? e.message : 'unknown error') };
  }
}
