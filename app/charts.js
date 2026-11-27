// charts.js — pure SVG-string builders for The Family Ledger.
// No imports, no DOM. Every function returns an SVG string.

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function defaultMoney(n) {
  const neg = n < 0;
  const abs = Math.abs(n);
  const s = abs.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  return (neg ? '-$' : '$') + s;
}

function niceMax(v) {
  if (v <= 0) return 100;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

// barChart(series, opts)
// series: [{label, income, spending}]
// opts: {title, width, height, incomeColor, spendingColor, money}
export function barChart(series, opts = {}) {
  const width = opts.width || 640;
  const height = opts.height || 300;
  const incomeColor = opts.incomeColor || '#2e6b4f';
  const spendingColor = opts.spendingColor || '#b3402e';
  const money = typeof opts.money === 'function' ? opts.money : defaultMoney;
  const padL = 58;
  const padR = 14;
  const padT = opts.title ? 30 : 12;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxV = niceMax(Math.max(0, ...series.flatMap((d) => [d.income || 0, d.spending || 0])));
  const y = (v) => padT + plotH - (v / maxV) * plotH;

  let s = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.title || 'Bar chart')}">`;
  if (opts.title) {
    s += `<text x="${padL}" y="18" font-size="14" font-weight="bold" fill="#22302a">${esc(opts.title)}</text>`;
  }
  // gridlines + y labels
  for (let i = 0; i <= 4; i++) {
    const v = (maxV * i) / 4;
    const yy = y(v);
    s += `<line x1="${padL}" y1="${yy}" x2="${width - padR}" y2="${yy}" stroke="#e2d9c2" stroke-width="1"/>`;
    s += `<text x="${padL - 6}" y="${yy + 4}" font-size="11" fill="#6b6f66" text-anchor="end">${esc(money(v))}</text>`;
  }
  // legend
  const lx = width - padR - 190;
  s += `<rect x="${lx}" y="${padT - 14}" width="12" height="12" fill="${incomeColor}"/>`;
  s += `<text x="${lx + 16}" y="${padT - 4}" font-size="11" fill="#22302a">Income</text>`;
  s += `<rect x="${lx + 82}" y="${padT - 14}" width="12" height="12" fill="${spendingColor}"/>`;
  s += `<text x="${lx + 98}" y="${padT - 4}" font-size="11" fill="#22302a">Spending</text>`;
  // bars
  const groupW = plotW / Math.max(1, series.length);
  const barW = Math.max(4, Math.min(34, groupW * 0.32));
  series.forEach((d, i) => {
    const gx = padL + i * groupW + groupW / 2;
    const inc = d.income || 0;
    const sp = d.spending || 0;
    const incH = Math.max(0, (inc / maxV) * plotH);
    const spH = Math.max(0, (sp / maxV) * plotH);
    s += `<rect x="${(gx - barW - 2).toFixed(1)}" y="${y(inc).toFixed(1)}" width="${barW}" height="${incH.toFixed(1)}" fill="${incomeColor}"><title>Income ${esc(money(inc))}</title></rect>`;
    s += `<rect x="${(gx + 2).toFixed(1)}" y="${y(sp).toFixed(1)}" width="${barW}" height="${spH.toFixed(1)}" fill="${spendingColor}"><title>Spending ${esc(money(sp))}</title></rect>`;
    s += `<text x="${gx.toFixed(1)}" y="${height - 10}" font-size="11" fill="#22302a" text-anchor="middle">${esc(d.label)}</text>`;
  });
  s += '</svg>';
  return s;
}

// donutChart(parts, opts)
// parts: [{label, value, color}]
// opts: {title, width, height, centerLabel, centerSub}
export function donutChart(parts, opts = {}) {
  const width = opts.width || 300;
  const height = opts.height || 300;
  const padT = opts.title ? 30 : 8;
  const cx = width / 2;
  const cy = padT + (height - padT) / 2;
  const r = Math.max(20, Math.min(cx, (height - padT) / 2) - 22);
  const total = parts.reduce((a, p) => a + Math.max(0, p.value || 0), 0);

  let s = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.title || 'Donut chart')}">`;
  if (opts.title) {
    s += `<text x="${cx}" y="18" font-size="14" font-weight="bold" fill="#22302a" text-anchor="middle">${esc(opts.title)}</text>`;
  }
  // track
  s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#e2d9c2" stroke-width="34"/>`;
  if (total > 0) {
    let offset = 25; // start at top
    parts.forEach((p) => {
      const v = Math.max(0, p.value || 0);
      if (v <= 0) return;
      const frac = v / total;
      const len = frac * 100;
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${esc(p.color || '#2e6b4f')}" stroke-width="34" pathLength="100" stroke-dasharray="${len.toFixed(2)} ${Math.max(0, 100 - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"><title>${esc(p.label)}: ${esc(String(p.value))}</title></circle>`;
      offset += len;
    });
  }
  if (opts.centerLabel) {
    s += `<text x="${cx}" y="${cy - 2}" font-size="20" font-weight="bold" fill="#22302a" text-anchor="middle">${esc(opts.centerLabel)}</text>`;
  }
  if (opts.centerSub) {
    s += `<text x="${cx}" y="${cy + 18}" font-size="11" fill="#6b6f66" text-anchor="middle">${esc(opts.centerSub)}</text>`;
  }
  s += '</svg>';
  return s;
}

// ringChart(pct, opts)
// opts: {title, size, centerLabel, centerSub, color, overColor}
// pct > 1 fills with overColor (red).
export function ringChart(pct, opts = {}) {
  const size = opts.size || 180;
  const color = opts.color || '#2e6b4f';
  const overColor = opts.overColor || '#b3402e';
  const over = pct > 1;
  const shown = Math.max(0, Math.min(1, pct));
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const padT = opts.title ? 22 : 0;

  let s = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(opts.title || 'Progress ring')}">`;
  if (opts.title) {
    s += `<text x="${cx}" y="16" font-size="13" font-weight="bold" fill="#22302a" text-anchor="middle">${esc(opts.title)}</text>`;
  }
  const ringCy = cy + (padT ? 6 : 0);
  s += `<circle cx="${cx}" cy="${ringCy}" r="${r}" fill="none" stroke="#e2d9c2" stroke-width="16"/>`;
  s += `<circle cx="${cx}" cy="${ringCy}" r="${r}" fill="none" stroke="${over ? overColor : color}" stroke-width="16" pathLength="100" stroke-dasharray="${(shown * 100).toFixed(1)} ${Math.max(0, 100 - shown * 100).toFixed(1)}" stroke-dashoffset="25" stroke-linecap="round"/>`;
  const label = opts.centerLabel !== undefined ? opts.centerLabel : Math.round(pct * 100) + '%';
  s += `<text x="${cx}" y="${ringCy - 2}" font-size="24" font-weight="bold" fill="#22302a" text-anchor="middle">${esc(label)}</text>`;
  if (opts.centerSub) {
    s += `<text x="${cx}" y="${ringCy + 20}" font-size="11" fill="#6b6f66" text-anchor="middle">${esc(opts.centerSub)}</text>`;
  }
  s += '</svg>';
  return s;
}

// miniBars(values, opts)
// values: [numbers]
// opts: {title, width, height, labels, color, money}
export function miniBars(values, opts = {}) {
  const width = opts.width || 320;
  const height = opts.height || 120;
  const color = opts.color || '#2e6b4f';
  const money = typeof opts.money === 'function' ? opts.money : defaultMoney;
  const labels = opts.labels || [];
  const padT = opts.title ? 24 : 8;
  const padB = 20;
  const padL = 6;
  const padR = 6;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxV = Math.max(1, ...values.map((v) => Math.abs(v || 0)));

  let s = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(opts.title || 'Mini bars')}">`;
  if (opts.title) {
    s += `<text x="${padL}" y="16" font-size="12" font-weight="bold" fill="#22302a">${esc(opts.title)}</text>`;
  }
  const n = Math.max(1, values.length);
  const slotW = plotW / n;
  const barW = Math.max(6, Math.min(40, slotW * 0.6));
  values.forEach((v, i) => {
    const val = v || 0;
    const h = Math.max(1, (Math.abs(val) / maxV) * plotH);
    const x = padL + i * slotW + (slotW - barW) / 2;
    const y = padT + plotH - h;
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" fill="${color}"><title>${esc(money(val))}</title></rect>`;
    if (labels[i]) {
      s += `<text x="${(padL + i * slotW + slotW / 2).toFixed(1)}" y="${height - 5}" font-size="10" fill="#6b6f66" text-anchor="middle">${esc(labels[i])}</text>`;
    }
  });
  s += '</svg>';
  return s;
}
