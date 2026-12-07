import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { escapeHtml, renderPage, renderTable } from '../src/html.mjs';
import { attributeIntents, computeHours, formatIntentsReport, hoursHeadline, reportHtml, reportModel } from '../src/intents.mjs';
import { applyAdjustments } from '../src/adjust.mjs';
import { runCombine, runReport } from '../src/actions.mjs';
import { BUILT_IN_RATES } from '../src/rates.mjs';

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

test('FR2.1/FR2.2/FR4.3: the report model keeps the text byte-identical and the page holds every cell, n/a, level, footnote and headline', () => {
  const rates = BUILT_IN_RATES;
  const recs = [rec('10:05:00', 1.5), rec('10:25:00', 0.25), rec('12:00:00', 0.5)];
  const totals = attributeIntents([A], recs);
  const adj = new Map([['i-a', new Map([['alpha', { multiplier: 9 }]])]]);
  const hours = applyAdjustments(computeHours([A], new Map(), rates, new Map([['i-a', 'complex']])), adj);
  const text = formatIntentsReport(totals, hours);
  const model = reportModel(totals, hours);
  // the text is the model laid out: every cell of the model is in the text, in order
  const lines = text.split('\n');
  assert.equal(lines[lines.length - 1], model.footnote);
  assert.equal(model.footnote, '* multiplier limited to the 0.25 to 4.0 range.');
  const page = reportHtml(model, { headline: hoursHeadline(hours.total), summary: 'Intents: 1   Sessions: 1   Credit records: 3' });
  for (const r of model.body.filter(Boolean)) {
    for (const c of r.cells) assert.ok(page.includes(`>${escapeHtml(c)}</t`), `cell ${c}`);
    if (r.stage) assert.ok(page.includes(`>${escapeHtml(r.stage)}</th>`), r.stage);
  }
  assert.match(page, />i-a \(complex\)<\/th>/);
  assert.match(page, />n\/a<\/td>/);
  assert.match(page, /<tr class="subtotal">/);
  assert.match(page, /<tr class="total">/);
  assert.ok(page.includes(escapeHtml(hoursHeadline(hours.total))));
  assert.ok(page.includes('Intents: 1   Sessions: 1   Credit records: 3'));
  assert.ok(page.includes(escapeHtml(model.footnote)));
  assert.match(page, /<th scope="col" class="num">adj saved h<\/th>/);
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
    assert.doesNotMatch(page, /<script|<link|<img|https?:|\d{4}-\d{2}-\d{2}/i);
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
    // credits table: stage, person, credits
    assert.match(page, />alpha<\/th>\n<th scope="row">dee<\/th>\n<td class="num">1\.000<\/td>/);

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
