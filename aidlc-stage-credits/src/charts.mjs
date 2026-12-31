// Inline-SVG charts for the HTML pages of `report --html` and `combine --html`. Pure functions: no
// file access, no clock; the same input gives the same text. The one inline script (CHART_SCRIPT) only
// shows or hides a series when its legend button is pressed and redraws the axis and the bars from the
// same scale function as the tool (`niceTicks`); without the script every series is drawn.
import { escapeHtml } from './html.mjs';

/**
 * Series colours (the Okabe-Ito palette, told apart with common colour-vision differences). Series are
 * also told apart by the legend's own labels and by their fixed order within a group, so colour is
 * never the only carrier of meaning. Bar values are written in dark text next to each bar.
 */
export const PALETTE = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#D55E00', '#56B4E9', '#F0E442', '#000000'];

/** Fixed colours of the named series, the same in every chart. */
export const SERIES_COLOURS = {
  credits: '#0072B2',
  actual: '#E69F00',
  manual: '#0072B2',
  adjManual: '#009E73',
  cocomo: '#CC79A7',
  saved: '#D55E00',
  adjSaved: '#56B4E9',
  elapsed: '#E69F00',
  timeline: '#0072B2',
  tokens: '#009E73',
  dollars: '#E69F00',
};

/**
 * Round axis ticks that cover `min` to `max` and zero: about five steps of 1, 2 or 5 times a power
 * of ten. Written in plain older JavaScript so the page script can carry this very function.
 * @returns {{lo:number, hi:number, step:number, decimals:number, ticks:number[]}}
 */
export function niceTicks(min, max) {
  var lo = Math.min(0, min);
  var hi = Math.max(0, max);
  if (!(hi - lo > 0)) hi = lo + 1;
  var raw = (hi - lo) / 5;
  var p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
  var f = raw / p;
  var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  var a = Math.floor(lo / step + 1e-9) * step;
  var b = Math.ceil(hi / step - 1e-9) * step;
  var decimals = Math.max(0, -Math.floor(Math.log(step) / Math.LN10 + 1e-9));
  var ticks = [];
  for (var i = 0; i <= 60; i++) {
    var v = a + i * step;
    if (v > b + step / 2) break;
    ticks.push(Number(v.toFixed(decimals)));
  }
  return { lo: a, hi: b, step: step, decimals: decimals, ticks: ticks };
}

/** A value as the page writes it: fixed `decimals`. */
export function formatValue(v, decimals) {
  return v.toFixed(decimals);
}

const W = 800;
const BAR = 16;
const BAR_GAP = 2;
const GROUP_GAP = 12;
const TOP = 8;
const AXIS = 28;
const RIGHT = 64;
const n1 = (x) => x.toFixed(1);

/** Left margin for the category labels: room for the longest label, within bounds. */
function leftMargin(labels) {
  const longest = Math.max(4, ...labels.map((l) => String(l).length));
  return Math.min(320, Math.max(90, Math.round(longest * 6.6) + 16));
}

/** The x of a value on a scale, for the plot from `x0` with width `pw`. */
function xOf(v, sc, x0, pw) {
  return x0 + ((v - sc.lo) / (sc.hi - sc.lo)) * pw;
}

function ticksSvg(sc, x0, pw, y0, y1) {
  const out = ['<g class="ticks">'];
  for (const v of sc.ticks) {
    const x = n1(xOf(v, sc, x0, pw));
    out.push(
      `<line x1="${x}" y1="${n1(y0)}" x2="${x}" y2="${n1(y1)}"></line>`,
      `<text x="${x}" y="${n1(y1 + 16)}" text-anchor="middle">${escapeHtml(formatValue(v, sc.decimals))}</text>`,
    );
  }
  out.push('</g>');
  return out.join('\n');
}

/**
 * A horizontal bar chart: one group per category, one bar per series in a fixed order. A missing value
 * (null) draws no bar, never a zero bar. Negative values run left of the zero line. Each bar has its
 * value written next to it and an SVG title (hover text) with the category, the series and the exact
 * value. The chart is `role="img"` with its title as the accessible name and a short description.
 * @param {{id:string, title:string, description?:string, categories:string[],
 *          series:{key:string, label:string, colour:string, values:(number|null)[]}[],
 *          unit?:string, decimals?:number, missingNote?:boolean}} spec
 * @returns {string} a `figure` with the legend (more than one series) and the SVG
 */
export function barChart({ id, title, description, categories, series, unit = '', decimals = 2, missingNote = false }) {
  const values = [];
  for (const s of series) for (const v of s.values) if (typeof v === 'number') values.push(v);
  const sc = niceTicks(values.length ? Math.min(...values) : 0, values.length ? Math.max(...values) : 0);
  const x0 = leftMargin(categories);
  const pw = W - x0 - RIGHT;
  const groupH = series.length * BAR + (series.length - 1) * BAR_GAP;
  const plotH = categories.length * groupH + Math.max(0, categories.length - 1) * GROUP_GAP;
  const y0 = TOP;
  const y1 = TOP + plotH + 4;
  const H = y1 + AXIS;
  const u = unit ? ` ${unit}` : '';
  const bars = [];
  categories.forEach((cat, ci) => {
    const gy = TOP + ci * (groupH + GROUP_GAP);
    bars.push(
      `<text class="cat" x="${n1(x0 - 8)}" y="${n1(gy + groupH / 2 + 4)}" text-anchor="end">${escapeHtml(cat)}</text>`,
    );
    series.forEach((s, si) => {
      const v = s.values[ci];
      if (typeof v !== 'number') return;
      const y = gy + si * (BAR + BAR_GAP);
      const a = xOf(Math.min(0, v), sc, x0, pw);
      const e = xOf(Math.max(0, v), sc, x0, pw);
      const w = Math.max(e - a, v === 0 ? 0 : 1);
      const lx = Math.max(xOf(v, sc, x0, pw), xOf(0, sc, x0, pw)) + 4;
      const label = formatValue(v, decimals);
      const hover = series.length > 1 ? `${cat}, ${s.label}: ${label}${u}` : `${cat}: ${label}${u}`;
      bars.push(
        `<g class="bar" data-s="${escapeHtml(s.key)}" data-v="${escapeHtml(String(v))}" data-dec="${decimals}">`,
        `<rect x="${n1(a)}" y="${n1(y)}" width="${n1(w)}" height="${BAR}" fill="${s.colour}"><title>${escapeHtml(hover)}</title></rect>`,
        `<text class="val" x="${n1(lx)}" y="${n1(y + BAR - 4)}">${escapeHtml(label)}</text>`,
        '</g>',
      );
    });
  });
  const largest = values.length ? Math.max(...values) : null;
  const desc =
    description ??
    `${series.map((s) => s.label).join(', ')} for ${categories.length} ${categories.length === 1 ? 'item' : 'items'}` +
      (largest === null ? '; no values.' : `; the largest value is ${formatValue(largest, decimals)}${u}.`);
  const svg = [
    `<svg id="${escapeHtml(id)}" class="bars" viewBox="0 0 ${W} ${n1(H)}" role="img" aria-labelledby="${escapeHtml(id)}-t ${escapeHtml(id)}-d"` +
      ` data-x0="${n1(x0)}" data-pw="${n1(pw)}" data-y0="${n1(y0)}" data-y1="${n1(y1)}">`,
    `<title id="${escapeHtml(id)}-t">${escapeHtml(title)}</title>`,
    `<desc id="${escapeHtml(id)}-d">${escapeHtml(desc)}</desc>`,
    ticksSvg(sc, x0, pw, y0, y1),
    `<line class="zero" x1="${n1(xOf(0, sc, x0, pw))}" y1="${n1(y0)}" x2="${n1(xOf(0, sc, x0, pw))}" y2="${n1(y1)}"></line>`,
    ...bars,
    '</svg>',
  ].join('\n');
  const notes = [];
  if (missingNote) notes.push('<p class="note">No bar means no figure.</p>');
  return [
    '<figure class="chart">',
    `<figcaption>${escapeHtml(title)}</figcaption>`,
    series.length > 1 ? legend(id, series) : '',
    svg,
    ...notes,
    '</figure>',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * The legend of a chart: one real `button` per series, pressed while the series is shown. The page
 * script toggles `aria-pressed` and redraws; without the script the buttons do nothing and every series
 * stays drawn.
 */
export function legend(chartId, series) {
  const out = [`<div class="legend" role="group" aria-label="Series shown">`];
  for (const s of series) {
    out.push(
      `<button type="button" class="legend-btn" data-chart="${escapeHtml(chartId)}" data-s="${escapeHtml(s.key)}" aria-pressed="true">` +
        `<span class="swatch" style="background:${s.colour}"></span>${escapeHtml(s.label)}</button>`,
    );
  }
  out.push('</div>');
  return out.join('\n');
}

const pad2 = (n) => String(n).padStart(2, '0');
/** A time as the page writes it, in UTC: `YYYY-MM-DD HH:MM`. */
export function formatUtc(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

/**
 * A timeline: one row per stage, its audit windows as segments along a time axis from the earliest
 * start to the latest end, in UTC. A segment is at least 2 px wide so a short stage can be seen; its
 * hover text gives the stage, start, end and hours. Colour carries no meaning here: rows are labelled.
 * @param {{id:string, title:string, rows:{label:string, segments:{start:number, end:number}[]}[]}} spec
 * @returns {string}
 */
export function timelineChart({ id, title, rows }) {
  const all = rows.flatMap((r) => r.segments);
  const t0 = all.length ? Math.min(...all.map((s) => s.start)) : 0;
  let t1 = all.length ? Math.max(...all.map((s) => s.end)) : 1;
  if (!(t1 > t0)) t1 = t0 + 60000;
  const x0 = leftMargin(rows.map((r) => r.label));
  const pw = W - x0 - 24;
  const y0 = TOP;
  const y1 = TOP + rows.length * (BAR + 6) + 4;
  const H = y1 + AXIS + 4;
  const xt = (t) => x0 + ((t - t0) / (t1 - t0)) * pw;
  const out = [];
  const tickCount = 4;
  out.push('<g class="ticks">');
  for (let i = 0; i <= tickCount; i++) {
    const t = t0 + ((t1 - t0) * i) / tickCount;
    const x = n1(xt(t));
    const anchor = i === 0 ? 'start' : i === tickCount ? 'end' : 'middle';
    out.push(
      `<line x1="${x}" y1="${n1(y0)}" x2="${x}" y2="${n1(y1)}"></line>`,
      `<text x="${x}" y="${n1(y1 + 16)}" text-anchor="${anchor}">${escapeHtml(formatUtc(t))}</text>`,
    );
  }
  out.push('</g>');
  rows.forEach((r, ri) => {
    const y = TOP + ri * (BAR + 6);
    out.push(`<text class="cat" x="${n1(x0 - 8)}" y="${n1(y + BAR - 4)}" text-anchor="end">${escapeHtml(r.label)}</text>`);
    for (const s of r.segments) {
      const a = xt(s.start);
      const w = Math.max(2, xt(s.end) - a);
      const hours = (s.end - s.start) / 3600000;
      const hover = `${r.label}: ${formatUtc(s.start)} to ${formatUtc(s.end)} UTC, ${hours.toFixed(2)} hours`;
      out.push(
        `<rect class="seg" x="${n1(a)}" y="${n1(y)}" width="${n1(w)}" height="${BAR}" fill="${SERIES_COLOURS.timeline}"><title>${escapeHtml(hover)}</title></rect>`,
      );
    }
  });
  const desc = all.length
    ? `${rows.length} stages from ${formatUtc(t0)} to ${formatUtc(t1)} UTC.`
    : 'No stage windows.';
  return [
    '<figure class="chart">',
    `<figcaption>${escapeHtml(title)}</figcaption>`,
    `<svg id="${escapeHtml(id)}" class="timeline" viewBox="0 0 ${W} ${n1(H)}" role="img" aria-labelledby="${escapeHtml(id)}-t ${escapeHtml(id)}-d">`,
    `<title id="${escapeHtml(id)}-t">${escapeHtml(title)}</title>`,
    `<desc id="${escapeHtml(id)}-d">${escapeHtml(desc)}</desc>`,
    ...out,
    '</svg>',
    '<p class="note">Times in UTC, from the audit trail. Hover a bar for its start, end and hours.</p>',
    '</figure>',
  ].join('\n');
}

/** CSS for the charts, added to the page when it has charts. */
export const CHART_CSS = [
  '.chart{margin:.5rem 0 1.5rem}',
  'figcaption{font-weight:600;margin:.25rem 0}',
  '.chart svg{display:block;width:100%;max-width:60rem;height:auto}',
  '.chart text{font-size:12px;fill:#1a1a1a}',
  '.chart .ticks line{stroke:#d0d0d0}',
  '.chart .ticks text{fill:#3a3a3a}',
  '.chart .zero{stroke:#1a1a1a;stroke-width:1.5}',
  '.legend{display:flex;flex-wrap:wrap;gap:.4rem;margin:.25rem 0 .4rem}',
  '.legend-btn{font:inherit;font-size:.85rem;border:1px solid #767676;background:#ffffff;color:#1a1a1a;border-radius:4px;padding:.15rem .55rem;cursor:pointer}',
  '.legend-btn[aria-pressed="false"]{color:#555555;text-decoration:line-through;background:#f3f3f3}',
  '.legend-btn:focus-visible{outline:2px solid #1a1a1a;outline-offset:2px}',
  '.swatch{display:inline-block;width:.8em;height:.8em;margin-right:.4em;vertical-align:-.05em;border:1px solid #1a1a1a}',
  '.note{font-size:.85rem;color:#3a3a3a}',
  'details{margin:.5rem 0 1rem}',
  'summary{font-weight:600;cursor:pointer;margin:.25rem 0}',
].join('\n');

/**
 * The one page script: a legend button shows or hides its series, and the chart's axis, bars and
 * value labels are redrawn for the visible series with `niceTicks`. No network, no storage, no `eval`,
 * no inline handlers; it only reads the page's own attributes.
 */
export const CHART_SCRIPT = [
  '(function () {',
  `  var niceTicks = ${niceTicks.toString()};`,
  '  function redraw(svg) {',
  '    var hidden = {};',
  "    var btns = document.querySelectorAll('button.legend-btn');",
  '    for (var i = 0; i < btns.length; i++) {',
  "      if (btns[i].getAttribute('data-chart') === svg.id && btns[i].getAttribute('aria-pressed') !== 'true') hidden[btns[i].getAttribute('data-s')] = true;",
  '    }',
  "    var bars = svg.querySelectorAll('g.bar');",
  '    var lo = 0, hi = 0;',
  '    for (var j = 0; j < bars.length; j++) {',
  "      var shown = !hidden[bars[j].getAttribute('data-s')];",
  "      bars[j].style.display = shown ? '' : 'none';",
  "      var v = Number(bars[j].getAttribute('data-v'));",
  '      if (shown) { if (v < lo) lo = v; if (v > hi) hi = v; }',
  '    }',
  '    var sc = niceTicks(lo, hi);',
  "    var x0 = Number(svg.getAttribute('data-x0')), pw = Number(svg.getAttribute('data-pw'));",
  "    var y0 = Number(svg.getAttribute('data-y0')), y1 = Number(svg.getAttribute('data-y1'));",
  '    function x(val) { return x0 + (val - sc.lo) / (sc.hi - sc.lo) * pw; }',
  '    for (var k = 0; k < bars.length; k++) {',
  "      var bv = Number(bars[k].getAttribute('data-v'));",
  "      var rect = bars[k].querySelector('rect');",
  '      var a = x(Math.min(0, bv)), e = x(Math.max(0, bv));',
  "      rect.setAttribute('x', a.toFixed(1));",
  "      rect.setAttribute('width', Math.max(e - a, bv === 0 ? 0 : 1).toFixed(1));",
  "      bars[k].querySelector('text').setAttribute('x', (Math.max(x(bv), x(0)) + 4).toFixed(1));",
  '    }',
  "    var zero = svg.querySelector('line.zero');",
  "    zero.setAttribute('x1', x(0).toFixed(1)); zero.setAttribute('x2', x(0).toFixed(1));",
  "    var tg = svg.querySelector('g.ticks');",
  '    while (tg.firstChild) tg.removeChild(tg.firstChild);',
  '    var ns = svg.namespaceURI;',
  '    for (var t = 0; t < sc.ticks.length; t++) {',
  '      var tx = x(sc.ticks[t]).toFixed(1);',
  "      var line = document.createElementNS(ns, 'line');",
  "      line.setAttribute('x1', tx); line.setAttribute('x2', tx);",
  "      line.setAttribute('y1', y0.toFixed(1)); line.setAttribute('y2', y1.toFixed(1));",
  "      var label = document.createElementNS(ns, 'text');",
  "      label.setAttribute('x', tx); label.setAttribute('y', (y1 + 16).toFixed(1));",
  "      label.setAttribute('text-anchor', 'middle');",
  '      label.textContent = sc.ticks[t].toFixed(sc.decimals);',
  '      tg.appendChild(line); tg.appendChild(label);',
  '    }',
  '  }',
  "  var buttons = document.querySelectorAll('button.legend-btn');",
  '  for (var b = 0; b < buttons.length; b++) {',
  "    buttons[b].addEventListener('click', function () {",
  "      var on = this.getAttribute('aria-pressed') !== 'true';",
  "      this.setAttribute('aria-pressed', on ? 'true' : 'false');",
  "      var svg = document.getElementById(this.getAttribute('data-chart'));",
  '      if (svg) redraw(svg);',
  '    });',
  '  }',
  '})();',
].join('\n');
