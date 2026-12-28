import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { CHART_SCRIPT, PALETTE, barChart, formatUtc, legend, niceTicks, timelineChart } from '../src/charts.mjs';

const bars = (svg) => [...svg.matchAll(/<g class="bar" data-s="([^"]*)" data-v="([^"]*)"[^>]*>\n<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)]
  .map((m) => ({ s: m[1], v: Number(m[2]), x: Number(m[3]), w: Number(m[4]) }));
const attr = (svg, name) => Number(new RegExp(`${name}="([\\d.]+)"`).exec(svg)[1]);

test('FR4.2: niceTicks gives round steps that cover the data and zero', () => {
  assert.deepEqual(niceTicks(0, 9.3).ticks, [0, 2, 4, 6, 8, 10]);
  assert.deepEqual(niceTicks(-3, 7), { lo: -4, hi: 8, step: 2, decimals: 0, ticks: [-4, -2, 0, 2, 4, 6, 8] });
  assert.deepEqual(niceTicks(0, 0.42).ticks, [0, 0.1, 0.2, 0.3, 0.4, 0.5]);
  assert.equal(niceTicks(0, 0.42).decimals, 1);
  assert.deepEqual(niceTicks(0, 0).ticks.slice(0, 2), [0, 0.2]);
  const big = niceTicks(0, 4261.05);
  assert.equal(big.step, 1000);
  assert.ok(big.hi >= 4261.05 && big.lo === 0);
});

test('FR2.3/FR4.2/FR4.5: bars follow the data on one shared scale; a missing value draws no bar; values and hover text are written', () => {
  const svg = barChart({
    id: 'c1',
    title: 'Hours',
    categories: ['one', 'two'],
    series: [
      { key: 'a', label: 'actual hours', colour: PALETTE[0], values: [5, 10] },
      { key: 'c', label: 'COCOMO hours', colour: PALETTE[3], values: [20, null] },
    ],
    unit: 'hours',
    missingNote: true,
  });
  const b = bars(svg);
  assert.equal(b.length, 3);
  const pw = attr(svg, 'data-pw');
  const sc = niceTicks(0, 20);
  const want = (v) => (v / (sc.hi - sc.lo)) * pw;
  for (const bar of b) assert.ok(Math.abs(bar.w - want(bar.v)) < 0.11, `${bar.s} ${bar.v}`);
  assert.equal(b.filter((x) => x.s === 'c').length, 1);
  assert.match(svg, /<text class="val" x="[\d.]+" y="[\d.]+">20\.00<\/text>/);
  assert.match(svg, /<title>one, COCOMO hours: 20\.00 hours<\/title>/);
  assert.doesNotMatch(svg, /two, COCOMO hours/);
  assert.ok(svg.includes('No bar means no figure.'));
  for (const t of sc.ticks) assert.ok(svg.includes(`>${t.toFixed(sc.decimals)}</text>`), `tick ${t}`);
});

test('FR2.4: a negative value runs left of the zero line', () => {
  const svg = barChart({ id: 'c2', title: 'Saved', categories: ['x', 'y'], series: [{ key: 's', label: 'saved hours', colour: PALETTE[4], values: [-6, 9] }] });
  const zero = Number(/<line class="zero" x1="([\d.]+)"/.exec(svg)[1]);
  const [neg, pos] = bars(svg);
  assert.ok(Math.abs(neg.x + neg.w - zero) < 0.11, 'negative bar ends at zero');
  assert.ok(Math.abs(pos.x - zero) < 0.11, 'positive bar starts at zero');
  assert.ok(neg.x < zero);
});

test('FR4.6/FR5.1: names are escaped everywhere; a chart is role="img" with a title and a description; legend buttons have aria-pressed', () => {
  const svg = barChart({
    id: 'c3',
    title: 'T <1> & "q"',
    categories: ['<script>x</script>', "o'k"],
    series: [
      { key: 'k<1>', label: 'a & b', colour: PALETTE[0], values: [1, 2] },
      { key: 'k2', label: 'c', colour: PALETTE[1], values: [3, 4] },
    ],
  });
  assert.doesNotMatch(svg, /<script>|<1>/);
  assert.ok(svg.includes('&lt;script&gt;x&lt;/script&gt;') && svg.includes('o&#39;k') && svg.includes('data-s="k&lt;1&gt;"'));
  assert.match(svg, /<svg id="c3" class="bars" viewBox="0 0 800 [\d.]+" role="img" aria-labelledby="c3-t c3-d"/);
  assert.match(svg, /<title id="c3-t">T &lt;1&gt; &amp; &quot;q&quot;<\/title>/);
  assert.match(svg, /<desc id="c3-d">a &amp; b, c for 2 items; the largest value is 4\.00\.<\/desc>/);
  assert.match(svg, /<button type="button" class="legend-btn" data-chart="c3" data-s="k&lt;1&gt;" aria-pressed="true">/);
  const one = barChart({ id: 'c4', title: 'One', categories: ['x'], series: [{ key: 'a', label: 'a', colour: PALETTE[0], values: [1] }] });
  assert.doesNotMatch(one, /legend-btn/);
  assert.match(legend('z', [{ key: 'a', label: 'A', colour: '#000000' }]), /<div class="legend" role="group" aria-label="Series shown">/);
});

test('FR2.5: the timeline places segments by their times in UTC, keeps short ones at least 2 px wide, and gives hover text', () => {
  const t = (h, m) => Date.UTC(2026, 0, 1, h, m);
  const svg = timelineChart({
    id: 't1',
    title: 'Timeline: i',
    rows: [
      { label: 'alpha', segments: [{ start: t(10, 0), end: t(11, 0) }, { start: t(13, 0), end: t(14, 0) }] },
      { label: 'beta', segments: [{ start: t(12, 0), end: t(12, 0) }] },
    ],
  });
  const segs = [...svg.matchAll(/<rect class="seg" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => ({ x: Number(m[1]), w: Number(m[2]) }));
  assert.equal(segs.length, 3);
  assert.ok(segs[1].x > segs[0].x + segs[0].w, 'second window later');
  assert.ok(Math.abs(segs[0].w - segs[1].w) < 0.11, 'equal windows, equal widths');
  assert.equal(segs[2].w, 2);
  assert.match(svg, /<title>alpha: 2026-01-01 10:00 to 2026-01-01 11:00 UTC, 1\.00 hours<\/title>/);
  assert.match(svg, />2026-01-01 10:00<\/text>/);
  assert.match(svg, />2026-01-01 14:00<\/text>/);
  assert.match(svg, /role="img" aria-labelledby="t1-t t1-d"/);
  assert.equal(formatUtc(t(9, 5)), '2026-01-01 09:05');
});

test('NFR7/FR4.3: the script is plain: no eval, no network, no storage, no inline handlers; it carries the same niceTicks', () => {
  assert.doesNotMatch(CHART_SCRIPT, /\beval\b|new Function|fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|document\.cookie|import\(|https?:/);
  assert.doesNotMatch(barChart({ id: 'x', title: 'x', categories: ['a'], series: [{ key: 'a', label: 'a', colour: '#000', values: [1] }] }), /\son[a-z]+=/i);
  assert.ok(CHART_SCRIPT.includes(niceTicks.toString()));
});

// A small fake DOM, enough for the page script: it checks that hiding a series rescales the rest.
function fakeDom(svgText) {
  const make = (tag, attrs = {}) => {
    const e = {
      tag,
      attrs: { ...attrs },
      style: {},
      children: [],
      textContent: '',
      getAttribute: (n) => (n in e.attrs ? e.attrs[n] : null),
      setAttribute: (n, v) => {
        e.attrs[n] = String(v);
      },
      appendChild: (c) => e.children.push(c),
      removeChild: (c) => e.children.splice(e.children.indexOf(c), 1),
      get firstChild() {
        return e.children[0] ?? null;
      },
    };
    return e;
  };
  const read = (re) => Object.fromEntries([...re].map((m) => [m[1], m[2]]));
  const svgAttrs = read(/<svg ([^>]*)>/.exec(svgText)[1].matchAll(/([\w-]+)="([^"]*)"/g));
  const svg = make('svg', svgAttrs);
  svg.namespaceURI = 'svg-ns';
  svg.id = svgAttrs.id; // a real element exposes its id attribute as the `id` property
  const gs = [];
  for (const m of svgText.matchAll(/<g class="bar" data-s="([^"]*)" data-v="([^"]*)"[^>]*>\n<rect ([^>]*)>/g)) {
    const g = make('g', { 'data-s': m[1], 'data-v': m[2] });
    const rect = make('rect', read(m[3].matchAll(/([\w-]+)="([^"]*)"/g)));
    const text = make('text');
    g.querySelector = (sel) => (sel === 'rect' ? rect : text);
    gs.push(g);
  }
  const zero = make('line');
  const ticks = make('g');
  svg.querySelectorAll = () => gs;
  svg.querySelector = (sel) => (sel === 'line.zero' ? zero : ticks);
  const buttons = [...svgText.matchAll(/<button [^>]*data-chart="([^"]*)" data-s="([^"]*)" aria-pressed="true">/g)].map((m) => {
    const b = make('button', { 'data-chart': m[1], 'data-s': m[2], 'aria-pressed': 'true' });
    b.addEventListener = (ev, fn) => {
      b.click = () => fn.call(b);
    };
    return b;
  });
  const document = {
    querySelectorAll: () => buttons,
    getElementById: (id) => (id === svg.attrs.id ? svg : null),
    createElementNS: (ns, tag) => make(tag),
  };
  return { document, svg, gs, buttons, ticks };
}

test('FR4.3/FR4.4: pressing a legend button hides its series and rescales the others; pressing again restores them', () => {
  const svg = barChart({
    id: 'c9',
    title: 'Hours',
    categories: ['one'],
    series: [
      { key: 'a', label: 'actual hours', colour: PALETTE[0], values: [10] },
      { key: 'c', label: 'COCOMO hours', colour: PALETTE[3], values: [1000] },
    ],
  });
  const before = bars(svg);
  const dom = fakeDom(svg);
  vm.runInNewContext(CHART_SCRIPT, { document: dom.document, Number, Math });
  const pw = attr(svg, 'data-pw');
  // without a press nothing changes (every series drawn, as with no script)
  assert.ok(before.find((b) => b.s === 'a').w < pw / 50);
  dom.buttons.find((b) => b.attrs['data-s'] === 'c').click();
  assert.equal(dom.buttons[1].attrs['aria-pressed'], 'false');
  assert.equal(dom.gs[1].style.display, 'none');
  const wA = Number(dom.gs[0].querySelector('rect').attrs.width);
  assert.ok(Math.abs(wA - pw) < 0.11, `actual bar fills the axis after hiding cocomo: ${wA}`);
  assert.ok(dom.ticks.children.some((c) => c.textContent === '10'));
  dom.buttons[1].click();
  assert.equal(dom.gs[1].style.display, '');
  assert.ok(Number(dom.gs[0].querySelector('rect').attrs.width) < pw / 50);
});

test('FR6.1/NFR2: the same input gives the same chart text', () => {
  const spec = () => ({ id: 'd', title: 'D', categories: ['a', 'b'], series: [{ key: 'k', label: 'k', colour: PALETTE[0], values: [1.5, 2] }] });
  assert.equal(barChart(spec()), barChart(spec()));
  const t = { id: 'e', title: 'E', rows: [{ label: 'a', segments: [{ start: 0, end: 3600000 }] }] };
  assert.equal(timelineChart(t), timelineChart(t));
});
