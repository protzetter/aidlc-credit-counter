import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { escapeHtml, renderPage, renderTable } from '../src/html.mjs';
import { DOLLAR_NOTE, attributeIntents, computeHours, formatIntentsReport, hoursHeadline, reportHtml, reportModel } from '../src/intents.mjs';
import { applyAdjustments } from '../src/adjust.mjs';
import { runCombine, runReport } from '../src/actions.mjs';
import { BUILT_IN_RATES } from '../src/rates.mjs';
import { parseStageWindows } from '../src/lib.mjs';

const ev = (ts, event, stage) => `**Timestamp**: 2026-01-01T${ts}Z\n**Event**: ${event}\n**Stage**: ${stage}\n`;
const audit = (...p) => p.join('\n---\n');
const A = {
  intent: 'i-a',
  text: audit(ev('10:00:00', 'STAGE_STARTED', 'alpha'), ev('10:10:00', 'STAGE_COMPLETED', 'alpha'), ev('10:20:00', 'STAGE_STARTED', 'beta'), ev('10:30:00', 'STAGE_COMPLETED', 'beta')),
};
const rec = (t, credits) => ({ timestamp: Date.parse(`2026-01-01T${t}Z`), credits });

test('FR4.2/FR4.3: escapeHtml and a page shell: lang, viewport, title, caption, scope, no script, no outside resource, no date', () => {
  assert.equal(escapeHtml(`<a href="x">&'</a>`), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  const table = renderTable({
    caption: 'Cap <1>',
    head: ['name', 'n'],
    rows: [{ cells: ['x<y', '1.00'] }, { cells: ['', '2.00'], kind: 'total' }],
    numeric: [false, true],
    rowHeaders: 1,
  });
  assert.match(table, /<caption>Cap &lt;1&gt;<\/caption>/);
  assert.match(table, /<th scope="col">name<\/th>/);
  assert.match(table, /<th scope="col" class="num">n<\/th>/);
  assert.match(table, /<th scope="row">x&lt;y<\/th>/);
  assert.match(table, /<td class="num">1\.00<\/td>/);
  assert.match(table, /<tr class="total">\n<td><\/td>/);
  const page = renderPage({ title: 'T & T', headline: ['h<1>'], sections: [table], notes: ['n"1'] });
  assert.match(page, /^<!DOCTYPE html>\n<html lang="en">/);
  assert.match(page, /<meta charset="utf-8">/);
  assert.match(page, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(page, /<title>T &amp; T<\/title>/);
  assert.match(page, /<p>h&lt;1&gt;<\/p>/);
  assert.match(page, /<p>n&quot;1<\/p>/);
  assert.doesNotMatch(page, /<script|<link|<img|https?:|src=|url\(|@import|\d{4}-\d{2}-\d{2}/i);
  assert.equal(renderPage({ title: 'T', sections: [table] }), renderPage({ title: 'T', sections: [table] }));
});

test('FR1.1/FR1.3/FR2/FR4.5/FR5.3: the report page holds the summary table, the charts with their values, no stage table, n/a not drawn as zero, the footnote and the headline', () => {
  const rates = BUILT_IN_RATES;
  const recs = [rec('10:05:00', 1.5), rec('10:25:00', 0.25), rec('12:00:00', 0.5)];
  const totals = attributeIntents([A], recs);
  const adj = new Map([['i-a', new Map([['alpha', { multiplier: 9 }]])]]);
  const hours = applyAdjustments(computeHours([A], new Map(), rates, new Map([['i-a', 'complex']])), adj);
  const text = formatIntentsReport(totals, hours);
  const model = reportModel(totals, hours);
  const lines = text.split('\n');
  assert.equal(lines[lines.length - 2], model.footnote);
  assert.equal(lines[lines.length - 1], DOLLAR_NOTE);
  assert.equal(model.footnote, '* multiplier limited to the 0.25 to 4.0 range.');
  const windows = new Map([['i-a', parseStageWindows(A.text)]]);
  const page = reportHtml(model, { headline: hoursHeadline(hours.total), summary: 'Intents: 1   Sessions: 1   Credit records: 3', windows });
  // summary table: the intent's subtotal cells, the outside row and the TOTAL, nothing per stage
  const sub = model.body.find((r) => r && r.kind === 'subtotal');
  const tot = model.body.find((r) => r && r.kind === 'total');
  for (const c of [...sub.cells, ...tot.cells]) assert.ok(page.includes(`>${escapeHtml(c)}</td>`), `cell ${c}`);
  assert.match(page, /<th scope="row"><a href="#intent-1">i-a \(complex\)<\/a><\/th>/);
  assert.match(page, /<th scope="row">outside any stage<\/th>/);
  assert.match(page, /<tr class="total">\n<th scope="row">TOTAL<\/th>/);
  assert.doesNotMatch(page, /<th scope="row">alpha<\/th>|<th scope="row">beta<\/th>/);
  // the charts: credits per intent (with outside any stage), hours, saved, per-stage credits, timeline
  for (const t of ['Kiro credits per intent', 'Estimated dollars per intent (est.)', 'Hours per intent: actual and the three manual estimates', 'Estimated hours saved per intent', 'Credits per stage: i-a', 'Timeline: i-a']) {
    assert.ok(page.includes(`<figcaption>${t}</figcaption>`), t);
  }
  assert.match(page, /<title>i-a \(complex\): 1\.750 credits<\/title>/);
  assert.match(page, /<title>outside any stage: 0\.500 credits<\/title>/);
  assert.match(page, /<title>alpha: 1\.500 credits<\/title>/);
  assert.match(page, /<title>alpha: 2026-01-01 10:00 to 2026-01-01 10:10 UTC, 0\.17 hours<\/title>/);
  // no cocomo figure: no bar, not a zero bar, and the note says so
  assert.doesNotMatch(page, /data-s="cocomo" data-v=/);
  assert.ok(page.includes('No bar means no figure.'));
  assert.ok(page.includes(escapeHtml(hoursHeadline(hours.total))));
  assert.ok(page.includes('Intents: 1   Sessions: 1   Credit records: 3'));
  assert.ok(page.includes(escapeHtml(model.footnote)));
  assert.match(page, /<details id="intent-1">\n<summary>i-a \(complex\)<\/summary>/);
  assert.match(page, /<nav class="sections" aria-label="Report sections">/);
  assert.match(page, /<table data-sortable>/);
  // one inline script, no outside resource, no inline handlers
  assert.equal(page.split('<script>').length - 1, 1);
  assert.doesNotMatch(page, /<link|<img|https?:|\ssrc=|url\(|@import|\son[a-z]+=/i);
});

// ---- writing the file ----
function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}
const usage = (ts, credits) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
function fixture() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-html-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'sessions');
  const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
  put(join(intents, 'active-intent'), 'i-a\n');
  put(join(intents, 'i-a', 'audit', 'a.md'), A.text);
  put(join(sessionsRoot, 'ws', 's1', 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(join(sessionsRoot, 'ws', 's1', 'messages.jsonl'), [usage('2026-01-01T10:05:00.000Z', 1.5), usage('2026-01-01T10:25:00.000Z', 0.25)].join('\n'));
  return { base, root, sessionsRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
const exp = (version, person, intent, extra = {}) =>
  JSON.stringify({
    format_version: version,
    tool_version: '1',
    person,
    intent,
    ...(version >= 2 ? { scope: 'poc', complexity: '' } : {}),
    exported_at: '2026-01-01T00:00:00Z',
    stages: [
      { stage: 'alpha', credits: 1, ...(version >= 2 ? { elapsed_hours: 1, multiplier: 1 } : {}), ...(version >= 5 ? { cocomo_hours: 12.5 } : {}) },
      { stage: 'beta', credits: 2, ...(version >= 2 ? { elapsed_hours: 1, multiplier: 1 } : {}), ...(version >= 5 ? { cocomo_hours: null } : {}) },
    ],
    outside: 0.5,
    ...extra,
  });
const noTemp = (dir) => readdirSync(dir).filter((n) => n.endsWith('.tmp'));

test('FR1.1/FR5.1/FR5.2/FR5.3/NFR2: report --html prints the same text, writes the page, refuses an existing file without force, replaces it with force, writes nothing on error, same bytes twice', () => {
  const f = fixture();
  try {
    const plain = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot });
    const r = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, html: 'out.html' });
    assert.deepEqual(r, plain);
    const page = readFileSync(join(f.root, 'out.html'), 'utf8');
    assert.match(page, /<title>Stage credits report<\/title>/);
    assert.ok(page.includes('i-a (no complexity)'));
    // one inline script for the legend buttons, no outside resource, no inline handlers (FR4.1, FR4.3)
    assert.equal(page.split('<script>').length - 1, 1);
    assert.doesNotMatch(page, /<link|<img|https?:|\ssrc=|url\(|@import|\son[a-z]+=/i);
    assert.match(page, /<svg id="chart-1" class="bars"/);
    assert.match(page, /<svg id="chart-\d+" class="timeline"/);
    for (const line of plain.stdout.split('\n').slice(0, 2)) assert.ok(page.includes(escapeHtml(line)), line);

    // refused without --force: figures still printed, message on stderr, exit 1, file untouched
    writeFileSync(join(f.root, 'out.html'), 'mine');
    const refused = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, html: 'out.html' });
    assert.equal(refused.exitCode, 1);
    assert.equal(refused.stdout, plain.stdout);
    assert.match(refused.stderr, /out\.html exists; use --force to replace it\./);
    assert.equal(readFileSync(join(f.root, 'out.html'), 'utf8'), 'mine');
    // replaced with --force, and the same input gives the same bytes
    const forced = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, html: 'out.html', force: true });
    assert.equal(forced.exitCode, 0);
    assert.equal(readFileSync(join(f.root, 'out.html'), 'utf8'), page);
    runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, html: 'two.html' });
    assert.equal(readFileSync(join(f.root, 'two.html'), 'utf8'), page);
    assert.deepEqual(noTemp(f.root), []);

    // a missing folder: message, exit 1, figures still printed, nothing left behind
    const nofolder = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, html: 'nope/out.html' });
    assert.equal(nofolder.exitCode, 1);
    assert.equal(nofolder.stdout, plain.stdout);
    assert.match(nofolder.stderr, /Cannot write nope\/out\.html: /);
    assert.equal(existsSync(join(f.root, 'nope')), false);

    // a command that fails writes nothing
    const bad = runReport({ startDir: f.root, sessionsRoot: join(f.base, 'missing'), html: 'bad.html' });
    assert.equal(bad.exitCode, 1);
    assert.equal(existsSync(join(f.root, 'bad.html')), false);
    const unknown = runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot, intents: ['zzz'], html: 'bad.html' });
    assert.equal(unknown.exitCode, 1);
    assert.equal(existsSync(join(f.root, 'bad.html')), false);
  } finally {
    f.cleanup();
  }
});

test('FR3.1/FR3.2/FR4.2/FR5: combine --html writes the page for v5, v4 and v1 inputs with the team total, notes and escaped names; no page without a usable file', () => {
  const f = fixture();
  try {
    put(join(f.root, 'v5.json'), exp(5, 'ana <b>&"x"', 'i<1>'));
    put(join(f.root, 'v4.json'), exp(4, 'bob', 'i<1>'));
    put(join(f.root, 'v1.json'), exp(1, 'dee', 'i<1>'));
    put(join(f.root, 'old.json'), exp(5, 'ana <b>&"x"', 'i<1>', { exported_at: '2025-01-01T00:00:00Z' }));
    put(join(f.root, 'bad.json'), '{oops');
    const files = ['v5.json', 'v4.json', 'v1.json', 'old.json', 'bad.json'];
    const plain = runCombine({ startDir: f.root, files });
    const r = runCombine({ startDir: f.root, files, html: 'c.html' });
    assert.deepEqual(r, plain);
    assert.equal(r.exitCode, 2);
    const page = readFileSync(join(f.root, 'c.html'), 'utf8');
    assert.match(page, /<title>Stage credits combined report<\/title>/);
    assert.doesNotMatch(page, /<b>|<1>/);
    assert.ok(page.includes('i&lt;1&gt;') && page.includes('ana &lt;b&gt;&amp;&quot;x&quot;'));
    assert.match(page, /<tr class="total">\n<td><\/td>\n<th scope="row">TEAM TOTAL<\/th>/);
    // every figure of the text is in the page: the hours table cells, the credits, the notes
    const hoursLine = plain.stdout.split('\n').find((l) => /TEAM TOTAL\s+\d+\.\d\d/.test(l) && /\d\.\d\d\s+[-\d.]+$/.test(l));
    for (const c of hoursLine.trim().split(/\s{2,}/)) if (c !== 'TEAM TOTAL') assert.ok(page.includes(`>${c}</td>`), c);
    assert.match(page, />12\.50<\/td>/);
    assert.match(page, />n\/a<\/td>/);
    assert.ok(page.includes('1 file left out of the hours figures'));
    assert.match(page, /old\.json \(newer: v5\.json\)/);
    assert.doesNotMatch(page, /bad\.json/);
    // charts instead of the per-stage credits tables (FR1.3, FR3): credits per intent and person,
    // hours and saved hours per intent and person, elapsed hours per stage, no timeline
    assert.doesNotMatch(page, /Credits per stage and person/);
    for (const t of ['Credits per intent and person', 'Hours per intent and person: actual and the three manual estimates', 'Estimated hours saved per intent and person', 'Elapsed hours per stage: i&lt;1&gt;']) {
      assert.ok(page.includes(`<figcaption>${t}</figcaption>`), t);
    }
    assert.doesNotMatch(page, /class="timeline"/);
    assert.ok(page.includes('<title>i&lt;1&gt;, dee: 3.500 credits</title>'));
    assert.ok(page.includes('<title>i&lt;1&gt; / ana &lt;b&gt;&amp;&quot;x&quot;, COCOMO hours: 12.50 hours</title>'));
    assert.doesNotMatch(page, /<title>i&lt;1&gt; \/ bob, COCOMO hours/);
    // elapsed hours per stage: summed over ana and bob (v1 dee has none)
    assert.ok(page.includes('<title>alpha: 2.00 hours</title>') && page.includes('<title>beta: 2.00 hours</title>'));
    assert.equal(page.split('<script>').length - 1, 1);
    assert.doesNotMatch(page, /<link|<img|https?:|\ssrc=|\son[a-z]+=/i);

    // nothing usable: no page, no file
    const none = runCombine({ startDir: f.root, files: ['bad.json'], html: 'none.html' });
    assert.equal(none.exitCode, 2);
    assert.equal(existsSync(join(f.root, 'none.html')), false);
    const nofiles = runCombine({ startDir: f.root, files: [], html: 'none.html' });
    assert.equal(nofiles.exitCode, 1);
    assert.equal(existsSync(join(f.root, 'none.html')), false);

    // refused, then forced
    const refused = runCombine({ startDir: f.root, files: ['v5.json'], html: 'c.html' });
    assert.equal(refused.exitCode, 1);
    assert.match(refused.stderr, /c\.html exists; use --force to replace it\./);
    assert.ok(refused.stdout.includes('TEAM TOTAL'));
    assert.equal(readFileSync(join(f.root, 'c.html'), 'utf8'), page);
    assert.equal(runCombine({ startDir: f.root, files: ['v5.json'], html: 'c.html', force: true }).exitCode, 0);
    assert.notEqual(readFileSync(join(f.root, 'c.html'), 'utf8'), page);
    assert.deepEqual(noTemp(f.root), []);
  } finally {
    f.cleanup();
  }
});

test('FR7.1: both READMEs and SKILL.md describe the graphs, the summary table, the legend buttons, the timeline and that no network is needed', () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  const docs = { pkgReadme: read('../README.md'), skill: read('../SKILL.md'), rootReadme: read('../../README.md') };
  for (const [name, text] of Object.entries(docs)) {
    assert.match(text, /graphs/i, `${name}: graphs`);
    assert.match(text, /summary table/i, `${name}: summary table`);
    assert.match(text, /legend buttons/i, `${name}: legend buttons`);
    assert.match(text, /timeline/i, `${name}: timeline`);
    assert.match(text, /UTC/, `${name}: timeline in UTC`);
    assert.match(text, /outside resource/i, `${name}: no outside resource`);
    assert.doesNotMatch(text, /same content \(inline CSS, no script|no script, no outside resource/, `${name}: 1.8.0 wording gone`);
  }
});

test('a table repeats the row header on blank plain rows and sits in a labelled, focusable scroll region', () => {
  const table = renderTable({
    caption: 'Cap',
    head: ['a', 'n'],
    rows: [{ cells: ['i1', '1'] }, { cells: ['', '2'] }, { cells: ['', '3'], kind: 'subtotal' }],
    numeric: [false, true],
    rowHeaders: 1,
  });
  assert.equal((table.match(/<th scope="row"[^>]*>i1<\/th>/g) || []).length, 2);
  assert.match(table, /<th scope="row" class="cont">i1<\/th>/);
  assert.match(table, /<tr class="subtotal">\n<td><\/td>/);
  const page = renderPage({ title: 'T', sections: [table] });
  assert.match(page, /<div class="scroll tablewrap" role="region" aria-label="Cap" tabindex="0">/);
  assert.match(page, /thead th\{position:sticky/);
});
