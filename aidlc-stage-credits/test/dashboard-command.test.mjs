import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli.mjs';
import { runReport } from '../src/actions.mjs';

const usage = (ts, credits) =>
  JSON.stringify({ timestamp: ts, payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: credits }] } });
const ev = (ts, event, stage) => `**Timestamp**: ${ts}\n**Event**: ${event}\n**Stage**: ${stage}\n`;

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}

function fixture({ noProject = false } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-dashcmd-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'kiro-sessions');
  mkdirSync(root, { recursive: true });
  if (!noProject) {
    const intents = join(root, 'aidlc', 'spaces', 'default', 'intents');
    put(join(intents, 'active-intent'), 'i-1\n');
    for (const [name, stage, from, to] of [['i-1', 'alpha', '10:00', '10:10'], ['i-2', 'gamma', '10:25', '10:40']]) {
      put(join(intents, name, 'audit', 'a.md'), [ev(`2026-01-01T${from}:00Z`, 'STAGE_STARTED', stage), ev(`2026-01-01T${to}:00Z`, 'STAGE_COMPLETED', stage)].join('\n---\n'));
    }
    const s = join(sessionsRoot, 'ws', 's1');
    put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [root] }));
    put(join(s, 'messages.jsonl'), [usage('2026-01-01T10:05:00.000Z', 1.5), usage('2026-01-01T10:30:00.000Z', 2)].join('\n'));
  }
  mkdirSync(sessionsRoot, { recursive: true });
  return { base, root, sessionsRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

const dataOf = (page) => JSON.parse(/<script id="dashboard-data" type="application\/json">(.*?)<\/script>/s.exec(page)[1]);

test('FR1/FR1.1: dashboard <file> writes the page and exits 0; an existing file is kept without --force', () => {
  const f = fixture();
  try {
    const env = { cwd: f.root, sessionsRoot: f.sessionsRoot };
    const r = main(['dashboard', 'd.html'], env);
    assert.equal(r.exitCode, 0, r.stderr);
    assert.equal(r.stdout, 'Dashboard written to d.html: 2 intents.');
    assert.match(readFileSync(join(f.root, 'd.html'), 'utf8'), /id="dashboard-data"/);
    writeFileSync(join(f.root, 'd.html'), 'mine');
    const again = main(['dashboard', 'd.html'], env);
    assert.equal(again.exitCode, 1);
    assert.equal(again.stderr, 'd.html exists; use --force to replace it.');
    assert.equal(readFileSync(join(f.root, 'd.html'), 'utf8'), 'mine');
    assert.equal(main(['dashboard', 'd.html', '--force'], env).exitCode, 0);
    assert.match(readFileSync(join(f.root, 'd.html'), 'utf8'), /^<!doctype html>/);
    // the report is not changed by sharing its collection step
    assert.match(runReport({ startDir: f.root, sessionsRoot: f.sessionsRoot }).stdout, /i-1 \(no complexity\)\s+alpha\s+1\.500/);
    assert.equal(main(['dashboard'], env).stderr.split('\n')[0], 'dashboard needs exactly one file name.');
  } finally {
    f.cleanup();
  }
});

test('FR1.2/FR1.3: --intent limits the intents; an unknown intent and a missing project give the report messages and no file', () => {
  const f = fixture();
  const g = fixture({ noProject: true });
  try {
    const env = { cwd: f.root, sessionsRoot: f.sessionsRoot };
    assert.equal(main(['dashboard', 'one.html', '--intent', 'i-2'], env).exitCode, 0);
    assert.deepEqual(dataOf(readFileSync(join(f.root, 'one.html'), 'utf8')).intents.map((i) => i.intent), ['i-2']);
    const unknown = main(['dashboard', 'x.html', '--intent', 'nope'], env);
    const report = main(['report', '--intent', 'nope'], env);
    assert.equal(unknown.exitCode, 1);
    assert.equal(unknown.stderr, report.stderr);
    assert.equal(existsSync(join(f.root, 'x.html')), false);
    const none = main(['dashboard', 'n.html'], { cwd: g.root, sessionsRoot: g.sessionsRoot });
    assert.equal(none.exitCode, 1);
    assert.equal(none.stderr, main([], { cwd: g.root, sessionsRoot: g.sessionsRoot }).stderr);
    assert.match(none.stderr, /^No AI-DLC project found/);
    assert.equal(existsSync(join(g.root, 'n.html')), false);
  } finally {
    f.cleanup();
    g.cleanup();
  }
});
