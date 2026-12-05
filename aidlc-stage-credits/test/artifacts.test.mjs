import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runArtifacts } from '../src/actions.mjs';
import { commitsInWindow, loadAdjustments, stageArtifactFiles } from '../src/project.mjs';

function put(file, text) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, text);
}
function tmp() {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'asc-art-')));
  return { base, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}
const GOOD = '{"format_version":1,"intents":{"i1":{"code-generation":{"multiplier":2}}}}';

test('FR2.1: the default adjustments file is found and --adjust-file replaces it', () => {
  const t = tmp();
  try {
    assert.equal(loadAdjustments({ projectDir: t.base }).adjustments, null);
    put(join(t.base, 'aidlc', 'stage-credits-adjustments.json'), GOOD);
    assert.equal(loadAdjustments({ projectDir: t.base }).adjustments.get('i1').get('code-generation').multiplier, 2);
    put(join(t.base, 'other.json'), GOOD.replace(':2', ':3'));
    const o = loadAdjustments({ projectDir: t.base, adjustFile: 'other.json' });
    assert.equal(o.adjustments.get('i1').get('code-generation').multiplier, 3);
  } finally {
    t.cleanup();
  }
});

test('FR2.5: a missing --adjust-file and an invalid default file are errors', () => {
  const t = tmp();
  try {
    assert.match(loadAdjustments({ projectDir: t.base, adjustFile: 'nope.json' }).error, /nope\.json cannot be read/);
    put(join(t.base, 'aidlc', 'stage-credits-adjustments.json'), '{oops');
    assert.match(loadAdjustments({ projectDir: t.base }).error, /not valid JSON/);
  } finally {
    t.cleanup();
  }
});

test('FR4.2: stage files are listed from both folder shapes, sorted, skipping .aidlc- folders', () => {
  const t = tmp();
  try {
    put(join(t.base, 'inception', 'requirements-analysis', 'requirements.md'), 'r');
    put(join(t.base, 'inception', 'requirements-analysis', 'sub', 'a.md'), 'a');
    put(join(t.base, 'inception', 'requirements-analysis', '.aidlc-x', 'hidden.md'), 'h');
    put(join(t.base, 'construction', 'code-generation', 'plan.md'), 'p');
    put(join(t.base, 'construction', 'u1-auth', 'code-generation', 'design.md'), 'd');
    put(join(t.base, 'construction', 'other-stage', 'x.md'), 'x');
    assert.deepEqual(stageArtifactFiles(t.base, 'requirements-analysis'), [
      'inception/requirements-analysis/requirements.md',
      'inception/requirements-analysis/sub/a.md',
    ]);
    assert.deepEqual(stageArtifactFiles(t.base, 'code-generation'), [
      'construction/code-generation/plan.md',
      'construction/u1-auth/code-generation/design.md',
    ]);
    assert.deepEqual(stageArtifactFiles(t.base, 'no-such-stage'), []);
    assert.deepEqual(stageArtifactFiles(join(t.base, 'missing'), 'x'), []);
  } finally {
    t.cleanup();
  }
});

function git(cwd, args, date) {
  execFileSync('git', args, {
    cwd,
    stdio: 'ignore',
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' },
  });
}

test('FR4.2: only commits inside the window (start <= t < end) are listed', () => {
  const t = tmp();
  try {
    git(t.base, ['init', '-q'], '2026-01-01T00:00:00Z');
    git(t.base, ['config', 'user.name', 't'], '2026-01-01T00:00:00Z');
    git(t.base, ['config', 'user.email', 't@example.com'], '2026-01-01T00:00:00Z');
    const times = ['2026-01-01T10:00:00Z', '2026-01-01T11:00:00Z', '2026-01-01T12:00:00Z'];
    for (const [i, d] of times.entries()) {
      put(join(t.base, `f${i}.txt`), String(i));
      git(t.base, ['add', '.'], d);
      git(t.base, ['commit', '-q', '-m', `c${i}`], d);
    }
    const hashes = execFileSync('git', ['log', '--format=%H', '--reverse'], { cwd: t.base, encoding: 'utf8' }).trim().split('\n');
    const start = Date.parse(times[1]);
    const end = Date.parse(times[2]);
    const r = commitsInWindow(t.base, start, end);
    assert.deepEqual(r.commits, [hashes[1]]);
    assert.equal(r.warning, undefined);
  } finally {
    t.cleanup();
  }
});

test('FR4.3: a folder without git gives an empty list and a warning', () => {
  const t = tmp();
  try {
    const r = commitsInWindow(t.base, 0, Date.now());
    assert.deepEqual(r.commits, []);
    assert.match(r.warning, /Cannot read git history/);
  } finally {
    t.cleanup();
  }
});

test('FR4.1/FR4.2: artifacts lists the files and only the commits inside the stage window', () => {
  const t = tmp();
  try {
    const intent = join(t.base, 'aidlc', 'spaces', 'default', 'intents', 'i-1');
    put(join(t.base, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1');
    put(
      join(intent, 'audit', 'a.md'),
      [
        '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n',
        '**Timestamp**: 2026-01-01T10:10:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: alpha\n',
      ].join('\n---\n'),
    );
    put(join(intent, 'inception', 'alpha', 'doc.md'), 'x');
    const d0 = '2026-01-01T09:00:00Z';
    git(t.base, ['init', '-q'], d0);
    git(t.base, ['config', 'user.name', 't'], d0);
    git(t.base, ['config', 'user.email', 't@example.com'], d0);
    const when = ['2026-01-01T09:30:00Z', '2026-01-01T10:05:00Z', '2026-01-01T11:00:00Z'];
    for (const [i, d] of when.entries()) {
      put(join(t.base, `f${i}.txt`), String(i));
      git(t.base, ['add', '.'], d);
      git(t.base, ['commit', '-q', '-m', `c${i}`], d);
    }
    const hashes = execFileSync('git', ['log', '--format=%H', '--reverse'], { cwd: t.base, encoding: 'utf8' }).trim().split('\n');
    const r = runArtifacts({ startDir: t.base });
    assert.equal(r.exitCode, 0);
    assert.equal(r.stderr, '');
    assert.match(r.stdout, /files:\n {4}inception\/alpha\/doc\.md/);
    assert.match(r.stdout, new RegExp(`commits:\\n {4}${hashes[1]}$`));
    assert.doesNotMatch(r.stdout, new RegExp(hashes[0]));
    assert.doesNotMatch(r.stdout, new RegExp(hashes[2]));
  } finally {
    t.cleanup();
  }
});

test('NFR2: no dependencies in package.json and no network calls in src or bin', () => {
  const root = join(import.meta.dirname, '..');
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  for (const dir of ['src', 'bin']) {
    for (const f of readdirSync(join(root, dir))) {
      const text = readFileSync(join(root, dir, f), 'utf8');
      assert.doesNotMatch(text, /fetch\(/, `${dir}/${f}`);
      assert.doesNotMatch(text, /node:https?|https?:\/\//, `${dir}/${f}`);
    }
  }
});
