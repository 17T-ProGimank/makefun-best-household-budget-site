const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function money(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (v < 0 ? '-' : '') + '$' + abs;
}

export function money0(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(Math.round(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (v < 0 ? '-' : '') + '$' + abs;
}

export function pct(n) {
  const v = Number(n) || 0;
  return Math.round(v * 100) + '%';
}

export function shortDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!m || m < 1 || m > 12 || !d) return dateStr;
  return MONTH_SHORT[m - 1] + ' ' + d;
}

export function monthName(monthKey) {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  const m = Number(parts[1]);
  if (!m || m < 1 || m > 12) return monthKey;
  return MONTH_NAMES[m - 1] + ' ' + parts[0];
}

export function monthShort(monthKey) {
  if (!monthKey || typeof monthKey !== 'string') return '';
  const parts = monthKey.split('-');
  if (parts.length < 2) return monthKey;
  const m = Number(parts[1]);
  if (!m || m < 1 || m > 12) return monthKey;
  return MONTH_SHORT[m - 1];
}

export function daysUntil(dateStr, fromDate) {
  if (!dateStr) return 0;
  const parts = String(dateStr).split('-').map(Number);
  const target = Date.UTC(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
  let from;
  if (fromDate instanceof Date) {
    from = Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate());
  } else if (typeof fromDate === 'string') {
    const fp = fromDate.split('-').map(Number);
    from = Date.UTC(fp[0], (fp[1] || 1) - 1, fp[2] || 1);
  } else {
    const now = new Date();
    from = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  }
  return Math.round((target - from) / 86400000);
}

export function clamp(n, lo, hi) {
  const v = Number(n);
  if (Number.isNaN(v)) return lo;
  if (v < lo) return lo;
  if (v > hi) return hi;
  return v;
}
