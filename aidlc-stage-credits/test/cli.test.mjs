import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main, toolVersion, USAGE } from '../src/cli.mjs';

const BIN = fileURLToPath(new URL('../bin/aidlc-stage-credits.mjs', import.meta.url));
const NOW = Date.parse('2026-01-01T11:00:00Z');

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}
function project() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-cli-')));
  const root = join(base, 'project');
  const sessionsRoot = join(base, 'sessions');
  put(join(root, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1');
  put(
    join(root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'audit', 'a.md'),
    '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n' +
      '\n---\n**Timestamp**: 2026-01-01T10:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: alpha\n',
  );
  put(join(sessionsRoot, 'ws', 's1', 'session.json'), JSON.stringify({ workspacePaths: [root] }));
  put(
    join(sessionsRoot, 'ws', 's1', 'messages.jsonl'),
    JSON.stringify({
      timestamp: '2026-01-01T10:05:00Z',
      payload: { type: 'usage_summary', promptTurnSummaries: [{ unit: 'credit', usage: 2 }] },
    }),
  );
  return { base, root, sessionsRoot, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

test('BR6.1: no action means report, and its exit code is passed through', () => {
  const p = project();
  try {
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW };
    const ok = main([], env);
    assert.equal(ok.exitCode, 0);
    assert.match(ok.stdout, /\nIntents: 1 /);
    assert.match(ok.stdout, /i-1 \(no complexity\)\s+alpha\s+2\.000/);
    const missing = main(['report'], { ...env, sessionsRoot: join(p.base, 'nope') });
    assert.equal(missing.exitCode, 1);
    assert.match(missing.stderr, /^No usage found for /);
  } finally {
    p.cleanup();
  }
});

test('FR3/FR4: --intent and --intent=<name> narrow the report, repeat, and unknown names exit 1', () => {
  const p = project();
  try {
    put(
      join(p.root, 'aidlc', 'spaces', 'default', 'intents', 'i-2', 'audit', 'a.md'),
      '**Timestamp**: 2026-01-01T10:20:00Z\n**Event**: STAGE_STARTED\n**Stage**: beta\n' +
        '\n---\n**Timestamp**: 2026-01-01T10:30:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: beta\n',
    );
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW };
    const all = main([], env);
    assert.match(all.stdout, /\nIntents: 2 /);
    for (const argv of [['--intent', 'i-2'], ['report', '--intent', 'i-2'], ['report', '--intent=i-2']]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 0, argv.join(' '));
      assert.match(r.stdout, /\nIntents: 1 /);
      assert.doesNotMatch(r.stdout, /alpha/);
      assert.match(r.stdout, /i-2 \(no complexity\)\s+beta\s+0\.000/);
    }
    const two = main(['report', '--intent', 'i-1', '--intent=i-2'], env);
    assert.match(two.stdout, /\nIntents: 2 /);
    const bad = main(['report', '--intent', 'nope'], env);
    assert.equal(bad.exitCode, 1);
    assert.match(bad.stderr, /Unknown intent: nope\. Intents that exist: i-1, i-2\./);
    assert.equal(main(['report', '--intent'], env).exitCode, 1);
    assert.equal(main(['report', '--wat'], env).exitCode, 1);
  } finally {
    p.cleanup();
  }
});

test('BR6.1: an unknown action prints the usage and exits 1', () => {
  const r = main(['frobnicate'], { cwd: '/', sessionsRoot: '/nope' });
  assert.equal(r.exitCode, 1);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /^Unknown action: frobnicate\n/);
  assert.ok(r.stderr.includes(USAGE));
});

test('BR6.1: export reads --person and --force; combine passes its files and exit code 2', () => {
  const p = project();
  try {
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW, toolVersion: '9.9.9' };
    assert.equal(main(['export', 'x.json', '--person', 'ana'], env).exitCode, 0);
    const exp = JSON.parse(readFileSync(join(p.root, 'x.json'), 'utf8'));
    assert.equal(exp.person, 'ana');
    assert.equal(exp.tool_version, '9.9.9');
    assert.equal(main(['export', 'x.json', '--person', 'ana'], env).exitCode, 1);
    assert.equal(main(['export', 'x.json', '--person=bo', '--force'], env).exitCode, 0);
    assert.equal(JSON.parse(readFileSync(join(p.root, 'x.json'), 'utf8')).person, 'bo');
    assert.equal(main(['export'], env).exitCode, 1);
    assert.equal(main(['export', 'y.json', '--person'], env).exitCode, 1);
    assert.equal(main(['export', 'y.json', '--wat'], env).exitCode, 1);

    put(join(p.root, 'bad.json'), 'nope');
    const c = main(['combine', 'x.json', 'bad.json'], env);
    assert.equal(c.exitCode, 2);
    assert.match(c.stdout, /alpha\s+bo\s+2\.000/);
    assert.equal(main(['combine'], env).exitCode, 1);
  } finally {
    p.cleanup();
  }
});

test('FR2.1/FR3.3/FR4.1: --adjust-file and --no-llm-adjust reach the actions; artifacts is routed; USAGE lists them', () => {
  const p = project();
  try {
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW, toolVersion: '1.5.0' };
    put(join(p.root, 'adj.json'), '{"format_version":1,"intents":{"i-1":{"alpha":{"multiplier":2}}}}');
    for (const argv of [['report', '--adjust-file', 'adj.json'], ['--adjust-file=adj.json']]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 0, argv.join(' '));
      assert.match(r.stdout, /adjusted manual hours/);
    }
    put(join(p.root, 'bad.json'), '{oops');
    assert.equal(main(['report', '--adjust-file', 'bad.json'], env).exitCode, 1);
    assert.equal(main(['report', '--adjust-file', 'bad.json', '--no-llm-adjust'], env).exitCode, 0);
    assert.equal(main(['--no-llm-adjust'], env).exitCode, 0);
    const e = main(['export', 'x.json', '--person', 'ana', '--adjust-file', 'adj.json'], env);
    assert.equal(e.exitCode, 0);
    assert.equal(JSON.parse(readFileSync(join(p.root, 'x.json'), 'utf8')).stages[0].multiplier, 2);
    assert.equal(main(['export', 'y.json', '--adjust-file', 'bad.json', '--no-llm-adjust'], env).exitCode, 0);
    assert.equal(main(['combine', 'x.json', '--no-llm-adjust'], env).exitCode, 0);
    assert.equal(main(['report', '--adjust-file'], env).exitCode, 1);
    assert.match(main(['report', '--adjust-file='], env).stderr, /--adjust-file needs a path/);
    const a = main(['artifacts'], env);
    assert.equal(a.exitCode, 0);
    assert.match(a.stdout, /Stage: alpha/);
    assert.equal(main(['artifacts', '--intent'], env).exitCode, 1);
    for (const opt of ['--adjust-file', '--no-llm-adjust', 'artifacts', 'adjust']) assert.ok(USAGE.includes(opt), opt);
  } finally {
    p.cleanup();
  }
});

test('FR1.4: adjust reads every option in both forms and refuses a bad one with the usage', () => {
  const p = project();
  try {
    put(join(p.root, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'inception', 'alpha', 'doc.md'), 'x');
    const fake = fileURLToPath(new URL('./fake-assistant.mjs', import.meta.url));
    put(join(p.root, 'rates.json'), JSON.stringify({ default: { default: 6 }, assistant: [process.execPath, fake, 'json:2', '-'] }));
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW };
    const written = () => JSON.parse(readFileSync(join(p.root, 'out.json'), 'utf8')).intents['i-1'].alpha.multiplier;
    const spaced = main(['adjust', '--intent', 'i-1', '--rates-file', 'rates.json', '--adjust-file', 'out.json', '--timeout', '20', '--yes'], env);
    assert.equal(spaced.exitCode, 0, spaced.stderr);
    assert.equal(written(), 2);
    rmSync(join(p.root, 'out.json'));
    const equals = main(['adjust', '--intent=i-1', '--all', '--rates-file=rates.json', '--adjust-file=out.json', '--timeout=20', '--yes'], env);
    assert.equal(equals.exitCode, 0, equals.stderr);
    assert.equal(written(), 2);
    const preview = main(['adjust', '--assistant', 'my-llm --flag'], env);
    assert.equal(preview.exitCode, 0);
    assert.match(preview.stdout, /Assistant: my-llm --flag \(from --assistant\)/);
    assert.match(main(['adjust', '--assistant=other-llm'], env).stdout, /Assistant: other-llm \(from --assistant\)/);
    for (const argv of [
      ['adjust', '--timeout'],
      ['adjust', '--timeout', 'abc'],
      ['adjust', '--timeout=0'],
      ['adjust', '--assistant'],
      ['adjust', '--assistant='],
      ['adjust', '--intent'],
      ['adjust', '--adjust-file'],
      ['adjust', '--rates-file='],
      ['adjust', '--wat'],
      ['adjust', 'stray'],
    ]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 1, argv.join(' '));
      assert.ok(r.stderr.endsWith(USAGE), argv.join(' '));
    }
    for (const opt of ['adjust', '--all', '--assistant', '--timeout', '--yes']) assert.ok(USAGE.includes(opt), opt);
  } finally {
    p.cleanup();
  }
});

test('FR1.3/FR1.4: --html reads both forms, a missing value is a usage error, USAGE lists --html and --force', () => {
  const p = project();
  try {
    const env = { cwd: p.root, sessionsRoot: p.sessionsRoot, now: NOW };
    for (const argv of [['--html', 'a.html'], ['report', '--html', 'b.html'], ['report', '--html=c.html']]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 0, argv.join(' '));
      assert.match(r.stdout, /\nIntents: 1 /);
    }
    for (const f of ['a.html', 'b.html', 'c.html']) assert.match(readFileSync(join(p.root, f), 'utf8'), /^<!DOCTYPE html>/);
    // an existing file is refused without --force and replaced with it
    const refused = main(['report', '--html', 'a.html'], env);
    assert.equal(refused.exitCode, 1);
    assert.match(refused.stderr, /a\.html exists; use --force to replace it\./);
    assert.match(refused.stdout, /\nIntents: 1 /);
    assert.equal(main(['report', '--html=a.html', '--force'], env).exitCode, 0);

    put(join(p.root, 'x.json'), '{"format_version":1,"tool_version":"1","person":"ana","intent":"i-1","exported_at":"2026-01-01T09:00:00Z","stages":[{"stage":"alpha","credits":1}],"outside":0}');
    assert.equal(main(['combine', 'x.json', '--html', 'combined.html'], env).exitCode, 0);
    assert.match(readFileSync(join(p.root, 'combined.html'), 'utf8'), /TEAM TOTAL/);
    assert.equal(main(['combine', 'x.json', '--html=combined.html'], env).exitCode, 1);
    assert.equal(main(['combine', 'x.json', '--html=combined.html', '--force'], env).exitCode, 0);

    for (const argv of [['report', '--html'], ['report', '--html='], ['--html'], ['combine', 'x.json', '--html'], ['combine', 'x.json', '--html=']]) {
      const r = main(argv, env);
      assert.equal(r.exitCode, 1, argv.join(' '));
      assert.match(r.stderr, /--html needs a file name\./);
      assert.ok(r.stderr.endsWith(USAGE), argv.join(' '));
    }
    const lines = USAGE.split('\n');
    for (const start of ['  aidlc-stage-credits [report]', '  aidlc-stage-credits combine']) {
      const line = lines.find((l) => l.startsWith(start));
      assert.ok(line.includes('--html <file>') && line.includes('--force'), start);
    }
  } finally {
    p.cleanup();
  }
});

test('FR1.2: the tool version comes from package.json', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(toolVersion(), pkg.version);
  assert.equal(pkg.version, '1.16.1');
  assert.equal(pkg.engines.node, '>=22');
  assert.equal(pkg.bin['aidlc-stage-credits'], 'bin/aidlc-stage-credits.mjs');
  assert.ok(pkg.files.includes('SKILL.md') && pkg.files.includes('README.md'));
});

test('BR6.1: the command file runs, prints the usage for an unknown action and exits 1', () => {
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'asc-home-')));
  try {
    const r = spawnSync(process.execPath, [BIN, 'frobnicate'], {
      cwd: home,
      env: { ...process.env, HOME: home, USERPROFILE: home },
      encoding: 'utf8',
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Unknown action: frobnicate/);
    assert.match(r.stderr, /aidlc-stage-credits combine/);
    assert.equal(readFileSync(BIN, 'utf8').split('\n')[0], '#!/usr/bin/env node');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
