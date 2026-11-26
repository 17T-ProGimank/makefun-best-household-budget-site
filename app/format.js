// format.js — small formatting helpers for The Family Ledger.
// Pure functions, no imports. Money uses US dollars with a comma
// thousands separator; dates use short English month names.

const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// money(1234.5) -> '$1,234.50'; money(-12.34) -> '-$12.34'.
// Always two decimals; the minus sign sits before the dollar sign.
export function money(n) {
  const value = Number(n) || 0;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const dollars = Math.floor(abs);
  const cents = Math.round((abs - dollars) * 100);
  const grouped = String(dollars).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sign + '$' + grouped + '.' + String(cents).padStart(2, '0');
}

// money0(1234.6) -> '$1,235'; money0(-50) -> '-$50'.
// Whole dollars, rounded to the nearest dollar.
export function money0(n) {
  const value = Number(n) || 0;
  const sign = value < 0 ? '-' : '';
  const grouped = String(Math.round(Math.abs(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sign + '$' + grouped;
}

// pct(0.34) -> '34%'; pct(1.03) -> '103%'. Rounds to whole percent.
export function pct(n) {
  return Math.round((Number(n) || 0) * 100) + '%';
}

// shortDate('2026-11-03') -> 'Nov 3'. Parses the string directly so
// the result never shifts with the viewer's timezone.
export function shortDate(dateStr) {
  const parts = String(dateStr).split('-');
  const month = Number(parts[1]) || 1;
  const day = Number(parts[2]) || 1;
  return MONTHS_SHORT[month - 1] + ' ' + day;
}

// monthName('2026-11') -> 'November 2026'.
export function monthName(monthStr) {
  const parts = String(monthStr).split('-');
  const month = Number(parts[1]) || 1;
  return MONTHS_LONG[month - 1] + ' ' + parts[0];
}

// monthShort('2026-06') -> 'Jun'.
export function monthShort(monthStr) {
  const parts = String(monthStr).split('-');
  const month = Number(parts[1]) || 1;
  return MONTHS_SHORT[month - 1];
}

// Whole days from `fromDate` until `dateStr` (negative when past).
// Both inputs are calendar dates, so the count is timezone-safe:
// '2026-11-21' from 2026-11-26 is -5, from 2026-11-18 is 3.
export function daysUntil(dateStr, fromDate) {
  const target = new Date(String(dateStr) + 'T00:00:00');
  const from = fromDate instanceof Date
    ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
    : new Date(String(fromDate).slice(0, 10) + 'T00:00:00');
  return Math.round((target - from) / 86400000);
}

// clamp(150, 0, 100) -> 100; clamp(-5, 0, 100) -> 0.
export function clamp(n, lo, hi) {
  const value = Number(n) || 0;
  if (value < lo) return lo;
  if (value > hi) return hi;
  return value;
}
