// charts.js — pure SVG-string builders. No imports, no DOM.
// Every function returns an SVG string and never produces NaN,
// even for empty or all-zero input.

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function num(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function fmtNum(n) {
  const v = num(n, 0);
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function defaultMoney(n) {
  const v = num(n, 0);
  const sign = v < 0 ? '-' : '';
  return sign + '$' + Math.abs(v).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function titleText(title, width) {
  if (!title) return '';
  return '<text x="' + width / 2 + '" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#22302a" font-family="system-ui, sans-serif">' + esc(title) + '</text>';
}

function emptySvg(title, width, height, message) {
  return '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" font-family="system-ui, sans-serif">'
    + titleText(title, width)
    + '<text x="' + width / 2 + '" y="' + height / 2 + '" text-anchor="middle" font-size="13" fill="#6b6f66">' + esc(message || 'No data') + '</text>'
    + '</svg>';
}

function polar(cx, cy, r, angleDeg) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

// Grouped bars: one income bar + one spending bar per series entry.
export function barChart(series, opts) {
  const o = opts || {};
  const width = Math.max(120, num(o.width, 640));
  const height = Math.max(120, num(o.height, 360));
  const incomeColor = o.incomeColor || '#2e6b4f';
  const spendingColor = o.spendingColor || '#b97f24';
  const money = typeof o.money === 'function' ? o.money : defaultMoney;

  const rows = Array.isArray(series) ? series : [];
  const clean = rows.map(function (s) {
    return {
      label: s && s.label != null ? String(s.label) : '',
      income: Math.max(0, num(s && s.income, 0)),
      spending: Math.max(0, num(s && s.spending, 0)),
    };
  });
  const total = clean.reduce(function (a, r) { return a + r.income + r.spending; }, 0);
  if (clean.length === 0 || total <= 0) {
    return emptySvg(o.title, width, height, 'No data to chart');
  }

  const top = o.title ? 36 : 16;
  const bottom = 58;
  const left = 56;
  const right = 16;
  const plotW = Math.max(10, width - left - right);
  const plotH = Math.max(10, height - top - bottom);
  let maxVal = 0;
  clean.forEach(function (r) {
    maxVal = Math.max(maxVal, r.income, r.spending);
  });
  if (!(maxVal > 0)) maxVal = 1;

  const groupW = plotW / clean.length;
  const barW = Math.max(2, Math.min(34, groupW * 0.32));
  const gap = 3;
  let out = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" font-family="system-ui, sans-serif">';
  out += titleText(o.title, width);

  // Gridlines + y labels (0, half, max).
  [0, 0.5, 1].forEach(function (f) {
    const y = top + plotH - f * plotH;
    out += '<line x1="' + left + '" y1="' + round1(y) + '" x2="' + (width - right) + '" y2="' + round1(y) + '" stroke="#e2d9c2" stroke-width="1"/>';
    out += '<text x="' + (left - 6) + '" y="' + round1(y + 4) + '" text-anchor="end" font-size="10" fill="#6b6f66">' + esc(money(f * maxVal)) + '</text>';
  });

  clean.forEach(function (r, i) {
    const cx = left + groupW * i + groupW / 2;
    const ih = (r.income / maxVal) * plotH;
    const sh = (r.spending / maxVal) * plotH;
    const base = top + plotH;
    const ix = cx - barW - gap / 2;
    const sx = cx + gap / 2;
    out += '<rect x="' + round1(ix) + '" y="' + round1(base - ih) + '" width="' + round1(barW) + '" height="' + round1(Math.max(0, ih)) + '" fill="' + esc(incomeColor) + '" rx="2"/>';
    out += '<rect x="' + round1(sx) + '" y="' + round1(base - sh) + '" width="' + round1(barW) + '" height="' + round1(Math.max(0, sh)) + '" fill="' + esc(spendingColor) + '" rx="2"/>';
    if (ih > 14) {
      out += '<text x="' + round1(ix + barW / 2) + '" y="' + round1(base - ih - 4) + '" text-anchor="middle" font-size="10" fill="#22302a">' + esc(money(r.income)) + '</text>';
    }
    if (sh > 14) {
      out += '<text x="' + round1(sx + barW / 2) + '" y="' + round1(base - sh - 4) + '" text-anchor="middle" font-size="10" fill="#22302a">' + esc(money(r.spending)) + '</text>';
    }
    out += '<text x="' + round1(cx) + '" y="' + (top + plotH + 16) + '" text-anchor="middle" font-size="11" fill="#22302a">' + esc(r.label) + '</text>';
  });

  // Axis baseline.
  out += '<line x1="' + left + '" y1="' + (top + plotH) + '" x2="' + (width - right) + '" y2="' + (top + plotH) + '" stroke="#22302a" stroke-width="1.5"/>';

  // Legend.
  const ly = height - 18;
  out += '<g font-size="11" fill="#22302a"><rect x="' + (width / 2 - 90) + '" y="' + (ly - 10) + '" width="10" height="10" fill="' + esc(incomeColor) + '" rx="2"/><text x="' + (width / 2 - 76) + '" y="' + ly + '">Income</text><rect x="' + (width / 2 + 6) + '" y="' + (ly - 10) + '" width="10" height="10" fill="' + esc(spendingColor) + '" rx="2"/><text x="' + (width / 2 + 20) + '" y="' + ly + '">Spending</text></g>';
  out += '</svg>';
  return out;
}

// Donut: SVG arcs with a centre label and a legend underneath.
export function donutChart(parts, opts) {
  const o = opts || {};
  const width = Math.max(120, num(o.width, 360));
  const height = Math.max(140, num(o.height, 360));
  const rows = Array.isArray(parts) ? parts : [];
  const clean = rows.map(function (p) {
    return {
      label: p && p.label != null ? String(p.label) : '',
      value: Math.max(0, num(p && p.value, 0)),
      color: (p && p.color) || '#2e6b4f',
    };
  });
  const total = clean.reduce(function (a, p) { return a + p.value; }, 0);
  const legendRows = clean.length;
  const legendH = legendRows * 20 + 8;
  const top = o.title ? 32 : 12;
  const chartH = Math.max(40, height - top - legendH);
  const cx = width / 2;
  const cy = top + chartH / 2;
  const outer = Math.max(10, Math.min(width / 2, chartH / 2) - 8);
  const inner = outer * 0.58;

  let out = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" font-family="system-ui, sans-serif">';
  out += titleText(o.title, width);

  if (clean.length === 0 || total <= 0) {
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + round1(outer) + '" fill="none" stroke="#e2d9c2" stroke-width="' + round1(outer - inner) + '"/>';
    out += '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" font-size="12" fill="#6b6f66">No data</text>';
  } else if (clean.filter(function (p) { return p.value > 0; }).length === 1) {
    const only = clean.find(function (p) { return p.value > 0; });
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + round1((outer + inner) / 2) + '" fill="none" stroke="' + esc(only.color) + '" stroke-width="' + round1(outer - inner) + '"/>';
  } else {
    let angle = 0;
    clean.forEach(function (p) {
      if (p.value <= 0) return;
      const sweep = (p.value / total) * 360;
      const start = angle;
      const end = angle + sweep;
      angle = end;
      const p1 = polar(cx, cy, outer, start);
      const p2 = polar(cx, cy, outer, end);
      const p3 = polar(cx, cy, inner, end);
      const p4 = polar(cx, cy, inner, start);
      const large = sweep > 180 ? 1 : 0;
      out += '<path d="M ' + round1(p1.x) + ' ' + round1(p1.y)
        + ' A ' + round1(outer) + ' ' + round1(outer) + ' 0 ' + large + ' 1 ' + round1(p2.x) + ' ' + round1(p2.y)
        + ' L ' + round1(p3.x) + ' ' + round1(p3.y)
        + ' A ' + round1(inner) + ' ' + round1(inner) + ' 0 ' + large + ' 0 ' + round1(p4.x) + ' ' + round1(p4.y)
        + ' Z" fill="' + esc(p.color) + '" stroke="#fffdf7" stroke-width="1"/>';
    });
  }

  if (o.centerLabel) {
    out += '<text x="' + cx + '" y="' + round1(cy - 2) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#22302a">' + esc(o.centerLabel) + '</text>';
  }
  if (o.centerSub) {
    out += '<text x="' + cx + '" y="' + round1(cy + 16) + '" text-anchor="middle" font-size="11" fill="#6b6f66">' + esc(o.centerSub) + '</text>';
  }

  // Legend.
  let ly = top + chartH + 18;
  clean.forEach(function (p) {
    const share = total > 0 ? Math.round((p.value / total) * 100) : 0;
    out += '<g font-size="11" fill="#22302a"><rect x="' + (width / 2 - 110) + '" y="' + (ly - 10) + '" width="10" height="10" fill="' + esc(p.color) + '" rx="2"/><text x="' + (width / 2 - 96) + '" y="' + ly + '">' + esc(p.label) + ' — ' + esc(fmtNum(p.value)) + ' (' + share + '%)</text></g>';
    ly += 20;
  });
  out += '</svg>';
  return out;
}

// Ring: a single progress ring. pct > 1 fills with overColor.
export function ringChart(pct, opts) {
  const o = opts || {};
  const size = Math.max(80, num(o.size, 180));
  const p = num(pct, 0);
  const frac = Math.min(1, Math.max(0, p));
  const color = p > 1 ? (o.overColor || '#b3402e') : (o.color || '#2e6b4f');
  const titleH = o.title ? 26 : 0;
  const width = size;
  const height = size + titleH;
  const cx = size / 2;
  const cy = titleH + size / 2;
  const r = size / 2 - 12;
  const circ = 2 * Math.PI * r;
  const shown = frac * circ;

  let out = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" font-family="system-ui, sans-serif">';
  if (o.title) {
    out += '<text x="' + (width / 2) + '" y="18" text-anchor="middle" font-size="13" font-weight="700" fill="#22302a" font-family="system-ui, sans-serif">' + esc(o.title) + '</text>';
  }
  out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + round1(r) + '" fill="none" stroke="#e2d9c2" stroke-width="14"/>';
  if (shown > 0) {
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + round1(r) + '" fill="none" stroke="' + esc(color) + '" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + round1(shown) + ' ' + round1(Math.max(0, circ - shown)) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
  }
  if (o.centerLabel) {
    out += '<text x="' + cx + '" y="' + round1(cy - 2) + '" text-anchor="middle" font-size="20" font-weight="700" fill="#22302a">' + esc(o.centerLabel) + '</text>';
  }
  if (o.centerSub) {
    out += '<text x="' + cx + '" y="' + round1(cy + 18) + '" text-anchor="middle" font-size="11" fill="#6b6f66">' + esc(o.centerSub) + '</text>';
  }
  out += '</svg>';
  return out;
}

// Mini vertical bars, e.g. a 6-month savings trend.
export function miniBars(values, opts) {
  const o = opts || {};
  const width = Math.max(120, num(o.width, 320));
  const height = Math.max(80, num(o.height, 140));
  const color = o.color || '#2e6b4f';
  const money = typeof o.money === 'function' ? o.money : null;
  const labels = Array.isArray(o.labels) ? o.labels : [];
  const vals = (Array.isArray(values) ? values : []).map(function (v) {
    return Math.max(0, num(v, 0));
  });
  const total = vals.reduce(function (a, v) { return a + v; }, 0);
  if (vals.length === 0 || total <= 0) {
    return emptySvg(o.title, width, height, 'No data to chart');
  }

  const top = o.title ? 30 : 10;
  const bottom = 24;
  const left = 8;
  const right = 8;
  const plotW = Math.max(10, width - left - right);
  const plotH = Math.max(10, height - top - bottom);
  let maxVal = 0;
  vals.forEach(function (v) { maxVal = Math.max(maxVal, v); });
  if (!(maxVal > 0)) maxVal = 1;

  const slotW = plotW / vals.length;
  const barW = Math.max(3, Math.min(28, slotW * 0.55));
  let out = '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" font-family="system-ui, sans-serif">';
  out += titleText(o.title, width);
  const base = top + plotH;
  vals.forEach(function (v, i) {
    const h = (v / maxVal) * plotH;
    const x = left + slotW * i + (slotW - barW) / 2;
    out += '<rect x="' + round1(x) + '" y="' + round1(base - h) + '" width="' + round1(barW) + '" height="' + round1(Math.max(0, h)) + '" fill="' + esc(color) + '" rx="2"/>';
    if (money && h > 12) {
      out += '<text x="' + round1(x + barW / 2) + '" y="' + round1(base - h - 4) + '" text-anchor="middle" font-size="9" fill="#22302a">' + esc(money(v)) + '</text>';
    }
    const label = labels[i] != null ? String(labels[i]) : '';
    if (label) {
      out += '<text x="' + round1(x + barW / 2) + '" y="' + (base + 14) + '" text-anchor="middle" font-size="10" fill="#6b6f66">' + esc(label) + '</text>';
    }
  });
  out += '<line x1="' + left + '" y1="' + base + '" x2="' + (width - right) + '" y2="' + base + '" stroke="#22302a" stroke-width="1"/>';
  out += '</svg>';
  return out;
}
