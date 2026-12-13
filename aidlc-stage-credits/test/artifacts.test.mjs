import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync, readFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runArtifacts } from '../src/actions.mjs';
import { commitsInWindow, loadAdjustments, readGitHistory, stageArtifactFiles } from '../src/project.mjs';
import {
  GIT_LOG_MARK,
  changedFilesInWindows,
  commitsBetween,
  locateChanges,
  parseFileWrites,
  parseGitLog,
  projectRelative,
} from '../src/changes.mjs';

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

// One Kiro session line; `tool_call` and `tool_result` are the shapes Kiro writes in messages.jsonl.
const call = (id, ts, toolName, args) =>
  JSON.stringify({ id: `m-${id}`, timestamp: ts, payload: { type: 'tool_call', toolCallId: id, toolName, args, status: 'pending' } });
const result = (id, success, content) =>
  JSON.stringify({ id: `r-${id}`, timestamp: '2026-01-01T00:00:00Z', payload: { type: 'tool_result', toolCallId: id, success, content } });

test('FR4.2: Kiro file writes are read with their size; real failures are left out, interrupted ones kept', () => {
  const text = [
    call('a', '2026-01-01T10:01:00Z', 'fs_write', { path: '/p/src/new.mjs', text: 'l1\nl2\nl3\n' }),
    result('a', true, 'ok'),
    call('b', '2026-01-01T10:02:00Z', 'str_replace', { path: 'src/old.mjs', oldStr: 'x\ny', newStr: 'x\ny\nz\nw' }),
    result('b', false, 'This tool was interrupted before it reported a result, so it may or may not have taken effect.'),
    call('c', '2026-01-01T10:03:00Z', 'fs_append', { path: 'src/log.mjs', text: 'one' }),
    result('c', false, 'oldStr not found in file'),
    call('d', '2026-01-01T10:04:00Z', 'read_file', { path: 'src/new.mjs' }),
    'not json',
  ].join('\n');
  assert.deepEqual(parseFileWrites(text), [
    { timestamp: Date.parse('2026-01-01T10:01:00Z'), path: '/p/src/new.mjs', tool: 'fs_write', added: 3, removed: 0 },
    { timestamp: Date.parse('2026-01-01T10:02:00Z'), path: 'src/old.mjs', tool: 'str_replace', added: 4, removed: 2 },
  ]);
});

test('FR4.2: changed files are the project files written inside the windows, record and install left out', () => {
  const root = '/proj';
  const at = (iso, path) => ({ timestamp: Date.parse(iso), path, added: 2, removed: 1 });
  const writes = [
    at('2026-01-01T09:59:59Z', '/proj/src/before.mjs'),
    at('2026-01-01T10:00:00Z', '/proj/src/a.mjs'),
    at('2026-01-01T10:05:00Z', 'src/a.mjs'),
    at('2026-01-01T10:06:00Z', '/proj/aidlc/spaces/default/intents/i/x.md'),
    at('2026-01-01T10:07:00Z', '/proj/.kiro/agents/a.md'),
    at('2026-01-01T10:08:00Z', '/elsewhere/b.mjs'),
    at('2026-01-01T10:10:00Z', '/proj/src/at-end.mjs'),
  ];
  const windows = [{ start: Date.parse('2026-01-01T10:00:00Z'), end: Date.parse('2026-01-01T10:10:00Z') }];
  assert.deepEqual(changedFilesInWindows(writes, windows, root), [{ path: 'src/a.mjs', writes: 2, added: 4, removed: 2 }]);
  assert.equal(projectRelative(root, '/proj/aidlc-stage-credits/x.mjs'), 'aidlc-stage-credits/x.mjs');
});

test('FR4.2: each changed file is located in the first later commit that holds it, or listed as not committed', () => {
  const log = [
    `${GIT_LOG_MARK}c3 300`, '', 'src/a.mjs', 'src/b.mjs',
    `${GIT_LOG_MARK}c2 200`, '', 'src/a.mjs',
    `${GIT_LOG_MARK}c1 100`, '', 'src/a.mjs', 'src/c.mjs',
  ].join('\n');
  const history = parseGitLog(log);
  assert.deepEqual(history.map((h) => h.hash), ['c1', 'c2', 'c3']);
  assert.deepEqual(commitsBetween(history, 150000, 250000), ['c2']);
  const r = locateChanges(history, ['src/a.mjs', 'src/b.mjs', 'src/d.mjs'], 150000);
  assert.deepEqual(r.later, [
    { hash: 'c2', files: ['src/a.mjs'] },
    { hash: 'c3', files: ['src/b.mjs'] },
  ]);
  assert.deepEqual(r.uncommitted, ['src/d.mjs']);
  assert.deepEqual(locateChanges(history, ['src/a.mjs'], 150000, ['c2']).later, []);
});

test('FR4.3: readGitHistory outside a repository is empty with a warning', () => {
  const t = tmp();
  try {
    const r = readGitHistory(t.base);
    assert.deepEqual(r.history, []);
    assert.match(r.warning, /Cannot read git history/);
  } finally {
    t.cleanup();
  }
});

test('FR4.1/FR4.2: artifacts lists files Kiro changed during a stage, committed later or not committed, sub-agents included', () => {
  const t = tmp();
  try {
    const proj = join(t.base, 'proj');
    const intent = join(proj, 'aidlc', 'spaces', 'default', 'intents', 'i-1');
    put(join(proj, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1');
    put(
      join(intent, 'audit', 'a.md'),
      [
        '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: build\n',
        '**Timestamp**: 2026-01-01T10:30:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: build\n',
        '**Timestamp**: 2026-01-01T10:30:00Z\n**Event**: STAGE_STARTED\n**Stage**: review\n',
        '**Timestamp**: 2026-01-01T10:40:00Z\n**Event**: STAGE_COMPLETED\n**Stage**: review\n',
      ].join('\n---\n'),
    );
    const d0 = '2026-01-01T09:00:00Z';
    git(proj, ['init', '-q'], d0);
    git(proj, ['config', 'user.name', 't'], d0);
    git(proj, ['config', 'user.email', 't@example.com'], d0);
    put(join(proj, 'src', 'a.mjs'), 'a\n');
    put(join(proj, 'src', 'b.mjs'), 'b\n');
    git(proj, ['add', 'src'], '2026-01-01T12:00:00Z');
    git(proj, ['commit', '-q', '-m', 'later'], '2026-01-01T12:00:00Z');
    put(join(proj, 'src', 'c.mjs'), 'c\n');
    const later = execFileSync('git', ['log', '--format=%H', '-1'], { cwd: proj, encoding: 'utf8' }).trim();

    const sessions = join(t.base, 'sessions');
    const s = join(sessions, 'ws', 'sess-1');
    put(join(s, 'session.json'), JSON.stringify({ workspacePaths: [proj] }));
    put(
      join(s, 'messages.jsonl'),
      [
        call('1', '2026-01-01T10:05:00Z', 'fs_write', { path: join(proj, 'src', 'a.mjs'), text: 'a\n' }),
        result('1', true, 'ok'),
        call('2', '2026-01-01T10:35:00Z', 'fs_write', { path: join(proj, 'src', 'later-stage.mjs'), text: 'x\n' }),
        result('2', true, 'ok'),
      ].join('\n'),
    );
    put(
      join(s, 'sub-executions', 'sub-1.jsonl'),
      [
        call('3', '2026-01-01T10:10:00Z', 'str_replace', { path: join(proj, 'src', 'b.mjs'), oldStr: 'b', newStr: 'b\nb2' }),
        result('3', true, 'ok'),
        call('4', '2026-01-01T10:20:00Z', 'fs_write', { path: join(proj, 'src', 'c.mjs'), text: 'c\n' }),
        result('4', false, 'This tool was interrupted before it reported a result.'),
      ].join('\n'),
    );

    const r = runArtifacts({ startDir: proj, sessionsRoot: sessions });
    assert.equal(r.exitCode, 0);
    assert.equal(r.stderr, '');
    const build = r.stdout.split('Stage: build')[1].split('Stage: review')[0];
    assert.match(build, /changed files: 3 \(\+4 -1 lines\)/);
    assert.match(build, /src\/a\.mjs \(1 write, \+1 -0\)/);
    assert.match(build, /src\/b\.mjs \(1 write, \+2 -1\)/);
    assert.match(build, new RegExp(`changes committed later:\\n {4}${later}\\n {6}src/a\\.mjs\\n {6}src/b\\.mjs`));
    assert.match(build, /not committed:\n {4}src\/c\.mjs/);
    assert.doesNotMatch(build, /later-stage/);
    assert.match(r.stdout.split('Stage: review')[1], /src\/later-stage\.mjs/);
  } finally {
    t.cleanup();
  }
});

test('FR4.3: artifacts warns when no Kiro session is found for the project', () => {
  const t = tmp();
  try {
    put(join(t.base, 'aidlc', 'spaces', 'default', 'intents', 'active-intent'), 'i-1');
    put(
      join(t.base, 'aidlc', 'spaces', 'default', 'intents', 'i-1', 'audit', 'a.md'),
      '**Timestamp**: 2026-01-01T10:00:00Z\n**Event**: STAGE_STARTED\n**Stage**: alpha\n',
    );
    const r = runArtifacts({ startDir: t.base, sessionsRoot: join(t.base, 'no-sessions') });
    assert.equal(r.exitCode, 0);
    assert.match(r.stderr, /no Kiro session found/);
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
