// charts.js — hand-rolled SVG chart builders for The Family Ledger.
// No imports, no DOM, no network: every function takes plain data in
// and returns an SVG string, so the output is deterministic and the
// methodology document can reproduce each figure by hand.
//
// Series shapes:
//   barChart  — [{ label, income, spending }] (grouped pairs)
//   donutChart — [{ label, value, color }]
//   ringChart — a single fraction 0..1 (e.g. 0.93 = 93% of budget used)
//   miniBars  — [number, ...] with optional labels

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fmtNum(v, digits) {
  const d = digits === undefined ? 0 : digits;
  return Number(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

function niceMax(values) {
  let max = 0;
  for (const v of values) if (Number(v) > max) max = Number(v);
  if (max <= 0) return 1;
  // Round the scale up to a tidy step so gridlines land on round numbers.
  const pow = Math.pow(10, Math.floor(Math.log10(max)));
  const norm = max / pow;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  return step * pow;
}

// Grouped bar chart: income bars beside spending bars for each label.
// opts: { title, width, height, incomeColor, spendingColor, money } —
// when money is true, values print as whole dollars with a $ sign.
export function barChart(series, opts) {
  const o = opts || {};
  const W = o.width || 640;
  const H = o.height || 300;
  const padL = 58, padR = 12, padT = 26, padB = 30;
  const iw = W - padL - padR, ih = H - padT - padB;
  const rows = series || [];
  const allVals = [];
  for (const r of rows) { allVals.push(Number(r.income) || 0, Number(r.spending) || 0); }
  const max = niceMax(allVals) * 1.1;
  const y = function (v) { return padT + (1 - v / max) * ih; };
  const slot = rows.length ? iw / rows.length : iw;
  const bw = Math.min(26, slot * 0.3);
  const grid = [0, 0.25, 0.5, 0.75, 1].map(function (f) {
    const val = max * f;
    return '<line x1="' + padL + '" y1="' + y(val).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y(val).toFixed(1) +
      '" stroke="#e2d9c2" stroke-width="1"/>' +
      '<text x="' + (padL - 6) + '" y="' + (y(val) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6b6f66">' +
      (o.money ? '$' : '') + fmtNum(val) + '</text>';
  }).join('');
  const bars = rows.map(function (r, i) {
    const cx = padL + slot * i + slot / 2;
    const inc = Number(r.income) || 0;
    const sp = Number(r.spending) || 0;
    const incH = Math.max(1, y(0) - y(inc));
    const spH = Math.max(1, y(0) - y(sp));
    const label = esc(r.label || r.month || '');
    const val = function (v) { return (o.money ? '$' : '') + fmtNum(v); };
    return '<rect x="' + (cx - bw - 2).toFixed(1) + '" y="' + y(inc).toFixed(1) + '" width="' + bw + '" height="' + incH.toFixed(1) +
      '" rx="3" fill="' + (o.incomeColor || '#2e6b4f') + '"><title>' + label + ' income: ' + val(inc) + '</title></rect>' +
      '<rect x="' + (cx + 2).toFixed(1) + '" y="' + y(sp).toFixed(1) + '" width="' + bw + '" height="' + spH.toFixed(1) +
      '" rx="3" fill="' + (o.spendingColor || '#b97f24') + '"><title>' + label + ' spending: ' + val(sp) + '</title></rect>' +
      '<text x="' + (cx - bw / 2 - 2).toFixed(1) + '" y="' + (y(inc) - 5).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#22302a">' + val(inc) + '</text>' +
      '<text x="' + (cx + bw / 2 + 2).toFixed(1) + '" y="' + (y(sp) - 5).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#22302a">' + val(sp) + '</text>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11" fill="#6b6f66">' + label + '</text>';
  }).join('');
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Income versus spending') + '">' +
    '<title>' + esc(o.title || 'Income versus spending') + '</title>' + grid + bars + '</svg>';
}

// Donut chart: one ring segment per part, sized by value.
// opts: { title, width, height, centerLabel, centerSub, colors }
export function donutChart(parts, opts) {
  const o = opts || {};
  const W = o.width || 320, H = o.height || 320;
  const cx = W / 2, cy = H / 2, R = 102, C = 2 * Math.PI * R;
  const rows = parts || [];
  const total = rows.reduce(function (s, r) { return s + (Number(r.value) || 0); }, 0);
  const palette = o.colors || ['#2f6fb2', '#3d9b4f', '#d97b29', '#7a5fc0', '#2a9d8f', '#c94f7c', '#e05252', '#8a6d3b', '#e0a100', '#5b7a6f'];
  let offset = 0.25; // start at the top of the ring
  const segs = rows.map(function (r, i) {
    const frac = total > 0 ? (Number(r.value) || 0) / total : 0;
    const len = frac * C;
    const gap = frac > 0 ? 2 : 0;
    const dash = Math.max(0, len - gap).toFixed(1) + ' ' + (C - Math.max(0, len - gap)).toFixed(1);
    const off = (-offset * C).toFixed(1);
    offset += frac;
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + (r.color || palette[i % palette.length]) +
      '" stroke-width="36" stroke-dasharray="' + dash + '" stroke-dashoffset="' + off + '">' +
      '<title>' + esc(r.label || '') + ': ' + fmtNum(r.value) + ' (' + Math.round(frac * 100) + '%)</title></circle>';
  }).join('');
  const center = '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="25" font-weight="800" fill="#1f4c37">' +
    esc(o.centerLabel || '') + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" font-size="11.5" fill="#6b6f66">' + esc(o.centerSub || '') + '</text>';
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Donut chart') + '">' +
    '<title>' + esc(o.title || 'Donut chart') + '</title>' + segs + center + '</svg>';
}

// Single progress ring: a full circle track plus one arc showing pct
// (a fraction 0..1; values above 1 fill the ring and turn red).
// opts: { title, size, centerLabel, centerSub, color, overColor }
export function ringChart(pct, opts) {
  const o = opts || {};
  const size = o.size || 180;
  const cx = size / 2, cy = size / 2, R = 68, C = 2 * Math.PI * R;
  const frac = Math.max(0, Math.min(1, Number(pct) || 0));
  const over = (Number(pct) || 0) > 1;
  const color = over ? (o.overColor || '#b3402e') : (o.color || '#2e6b4f');
  const dash = (frac * C).toFixed(1) + ' ' + C.toFixed(1);
  return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="' +
    esc(o.title || 'Progress ring') + '">' +
    '<title>' + esc(o.title || 'Progress ring') + '</title>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="#e2d9c2" stroke-width="16"/>' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + color +
    '" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + dash +
    '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>' +
    '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="26" font-weight="800" fill="#1f4c37">' +
    esc(o.centerLabel || '') + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 19) + '" text-anchor="middle" font-size="11.5" fill="#6b6f66">' + esc(o.centerSub || '') + '</text></svg>';
}

// Small sparkline bars for the dashboard trend.
// values: [number, ...]; opts: { title, width, height, labels, color, money }
export function miniBars(values, opts) {
  const o = opts || {};
  const W = o.width || 560, H = o.height || 120;
  const padL = 6, padR = 6, padT = 20, padB = 22;
  const iw = W - padL - padR, ih = H - padT - padB;
  const rows = values || [];
  const max = niceMax(rows);
  const slot = rows.length ? iw / rows.length : iw;
  const bw = Math.min(34, slot * 0.55);
  const bars = rows.map(function (v, i) {
    const val = Number(v) || 0;
    const h = Math.max(2, (val / max) * ih);
    const cx = padL + slot * i + slot / 2;
    const label = (o.labels && o.labels[i]) || '';
    return '<rect x="' + (cx - bw / 2).toFixed(1) + '" y="' + (padT + ih - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) +
      '" rx="3" fill="' + (o.color || '#2e6b4f') + '"><title>' + esc(label) + ': ' + (o.money ? '$' : '') + fmtNum(val) + '</title></rect>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (padT + ih - h - 4).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#22302a">' +
      (o.money ? '$' : '') + fmtNum(val) + '</text>' +
      '<text x="' + cx.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#6b6f66">' + esc(label) + '</text>';
  }).join('');
  return '<svg class="trend-mini" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.title || 'Mini bar trend') + '">' +
    '<title>' + esc(o.title || 'Mini bar trend') + '</title>' + bars + '</svg>';
}
