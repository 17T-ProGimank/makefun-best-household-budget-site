// format.js — pure formatting helpers. No imports, no DOM.

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// Insert thousands separators into the integer part of a decimal string.
function groupThousands(intPart) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// money(n) → '$1,234.50' (2 decimals, '-' before '$' when negative).
export function money(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num).toFixed(2);
  const [intPart, fracPart] = abs.split('.');
  return sign + '$' + groupThousands(intPart) + '.' + fracPart;
}

// money0(n) → '$1,235' (whole dollars, rounded).
export function money0(n) {
  const num = Number(n) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(Math.round(num)).toString();
  return sign + '$' + groupThousands(abs);
}

// pct(n) → '34%' from 0.34.
export function pct(n) {
  return Math.round((Number(n) || 0) * 100) + '%';
}

// shortDate('2026-11-03') → 'Nov 3'. Parses the string, never a Date.
export function shortDate(dateStr) {
  const parts = String(dateStr).split('-');
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  return MONTHS_SHORT[month - 1] + ' ' + day;
}

// monthName('2026-11') → 'November 2026'.
export function monthName(monthKey) {
  const parts = String(monthKey).split('-');
  const month = Number(parts[1]);
  return MONTHS_FULL[month - 1] + ' ' + parts[0];
}

// monthShort('2026-06') → 'Jun'.
export function monthShort(monthKey) {
  const parts = String(monthKey).split('-');
  return MONTHS_SHORT[Number(parts[1]) - 1];
}

// daysUntil(dateStr, fromDate) → whole days from fromDate to dateStr.
// Both are 'YYYY-MM-DD' strings; computed in UTC so no timezone shift.
export function daysUntil(dateStr, fromDate) {
  const a = String(dateStr).split('-').map(Number);
  const b = String(fromDate).split('-').map(Number);
  const msA = Date.UTC(a[0], a[1] - 1, a[2]);
  const msB = Date.UTC(b[0], b[1] - 1, b[2]);
  return Math.round((msA - msB) / 86400000);
}

export function clamp(n, lo, hi) {
  const num = Number(n);
  if (Number.isNaN(num)) return lo;
  if (num < lo) return lo;
  if (num > hi) return hi;
  return num;
}
