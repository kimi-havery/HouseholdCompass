// 家計コンパス — draw.js
//
// Hand-drawn SVG charts and the small formatting helpers every page
// shares. No chart library, no canvas, no network: the SVG is built
// as text and dropped into the page. Colours come from the site's
// palette so the charts and the stylesheet always agree.

const PALETTE = [
  '#22345c', '#c2452d', '#2e7d6b', '#d9a441', '#5b7fa6',
  '#8a6d3b', '#7a4a6e', '#4a7a8c', '#a65a3a', '#6b8e5a',
];

// 123,456 → "123,456円". Amounts are always whole yen here.
function fmtYen(n) {
  const v = Math.round(Number(n) || 0);
  return v.toLocaleString('ja-JP') + '円';
}

// part / whole → "30.2%".
function fmtPct(part, whole) {
  if (!whole) return '—';
  return ((part / whole) * 100).toFixed(1) + '%';
}

// Escape text that came from the user (ledger memos, goal names,
// subscription names) before it goes into innerHTML.
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Donut of the spending mix. Each slice is a circle stroke with a
// dash pattern; the hole carries the total in the middle.
function pieChart(rows, total, centreLabel) {
  const R = 74;
  const C = 2 * Math.PI * R;
  let offset = 0.25; // start at the top, run clockwise
  const slices = rows.map((row, i) => {
    const frac = row.yen / total;
    const dash = Math.max(frac * C - 1.5, 0.5);
    const gap = C - dash;
    const s = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${PALETTE[i % PALETTE.length]}" stroke-width="30" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" stroke-dashoffset="${(-offset * C).toFixed(2)}" />`;
    offset += frac;
    return s;
  }).join('');
  const legend = rows.map((row, i) => {
    return `<li><i style="background:${PALETTE[i % PALETTE.length]}"></i>${esc(row.label)} <b>${fmtPct(row.yen, total)}</b></li>`;
  }).join('');
  return `<div class="pie-wrap">
    <svg class="pie" viewBox="0 0 200 200" role="img" aria-label="${esc(centreLabel)}の円グラフ">
      <circle cx="100" cy="100" r="${R}" fill="none" stroke="#eee7d6" stroke-width="30" />
      ${slices}
      <text x="100" y="96" text-anchor="middle" class="pie-total">${fmtYen(total)}</text>
      <text x="100" y="116" text-anchor="middle" class="pie-cap">${esc(centreLabel)}</text>
    </svg>
    <ul class="pie-legend">${legend}</ul>
  </div>`;
}

// Horizontal bars, one row per item, longest bar scaled to 100%.
function barList(rows, unit) {
  const top = Math.max(...rows.map((r) => r.yen), 1);
  const items = rows.map((row, i) => {
    const w = Math.max((row.yen / top) * 100, 0.6);
    return `<div class="bar-row">
      <span class="bar-name">${esc(row.label)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${w.toFixed(1)}%;background:${PALETTE[i % PALETTE.length]}"></span></span>
      <span class="bar-val">${fmtYen(row.yen)}</span>
    </div>`;
  }).join('');
  return `<div class="bars" role="img" aria-label="棒グラフ（${esc(unit)}）">${items}</div>`;
}

// Vertical columns with a dashed line for the yearly average.
function columnChart(rows, average, averageLabel) {
  const W = 640;
  const H = 260;
  const PAD_B = 34;
  const PAD_T = 16;
  const top = Math.max(...rows.map((r) => r.yen), average) * 1.08;
  const slot = W / rows.length;
  const bw = Math.min(64, slot * 0.55);
  const yOf = (v) => PAD_T + (1 - v / top) * (H - PAD_B - PAD_T);
  const cols = rows.map((row, i) => {
    const x = slot * i + (slot - bw) / 2;
    const y = yOf(row.yen);
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - PAD_B - y).toFixed(1)}" rx="4" fill="${PALETTE[i % PALETTE.length]}" />
      <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" class="col-val">${fmtYen(row.yen)}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" class="col-lab">${esc(row.month)}</text>`;
  }).join('');
  const avgY = yOf(average);
  return `<svg class="cols" viewBox="0 0 ${W} ${H}" role="img" aria-label="月別支出の棒グラフ">
    <line x1="0" y1="${avgY.toFixed(1)}" x2="${W}" y2="${avgY.toFixed(1)}" class="avg-line" />
    <text x="${W - 4}" y="${(avgY - 6).toFixed(1)}" text-anchor="end" class="avg-lab">${esc(averageLabel)} ${fmtYen(average)}</text>
    ${cols}
  </svg>`;
}
