import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from '../src/cli.mjs';
import { BUILT_IN_RATES, loadRates, parseRates, resolveHours } from '../src/rates.mjs';
const project = () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'asc-init-')));
  mkdirSync(join(root, 'aidlc'));
  return root;
};
const run = (root, args) => main(['init', ...args], { cwd: root, sessionsRoot: join(root, 'none') });
const FILE = (root) => join(root, 'aidlc', 'stage-credits-rates.json');
test('init: writes the built-in table, limits and money; the file gives the same hours as the built-ins', () => {
  const root = project();
  const r = run(root, ['--hourly-rate', '100']);
  assert.equal(r.exitCode, 0, r.stderr);
  const text = readFileSync(FILE(root), 'utf8');
  const parsed = parseRates(text, 'x');
  assert.ok(!parsed.error);
  assert.deepEqual(parsed.money, { hourlyRate: 100, creditCost: 0.02, currency: 'USD' });
  assert.deepEqual(parsed.limits, { small_max: 20, medium_max: 45 });
  const loaded = loadRates({ projectDir: root });
  for (const scope of Object.keys(BUILT_IN_RATES)) {
    for (const stage of Object.keys(BUILT_IN_RATES[scope].stages)) {
      assert.equal(resolveHours(loaded.rates, scope, stage, 'medium').hours, resolveHours(BUILT_IN_RATES, scope, stage, 'medium').hours);
    }
  }
});
test('init: without --hourly-rate the money entry has no hourly_rate and says how to add it', () => {
  const root = project();
  const r = run(root, ['--currency', 'eur']);
  assert.equal(r.exitCode, 0);
  assert.match(r.stdout, /hourly_rate/);
  assert.deepEqual(parseRates(readFileSync(FILE(root), 'utf8'), 'x').money, { hourlyRate: null, creditCost: 0.02, currency: 'EUR' });
});
test('init: keeps an existing file without --force and replaces it with --force', () => {
  const root = project();
  writeFileSync(FILE(root), '{"money":{"hourly_rate":7}}\n');
  const r = run(root, []);
  assert.equal(r.exitCode, 1);
  assert.match(r.stderr, /exists; use --force/);
  assert.equal(readFileSync(FILE(root), 'utf8'), '{"money":{"hourly_rate":7}}\n');
  assert.equal(run(root, ['--force']).exitCode, 0);
  assert.ok(parseRates(readFileSync(FILE(root), 'utf8'), 'x').rates.express);
});
test('init: --rates-file writes there, creating its folder', () => {
  const root = project();
  const r = run(root, ['--rates-file', 'cfg/rates.json']);
  assert.equal(r.exitCode, 0, r.stderr);
  assert.ok(existsSync(join(root, 'cfg', 'rates.json')));
  assert.ok(!existsSync(FILE(root)));
});
test('init: bad options and a folder without a project fail with a message', () => {
  const root = project();
  assert.match(run(root, ['--hourly-rate', '0']).stderr, /above zero/);
  assert.match(run(root, ['--currency', 'dollars']).stderr, /three-letter/);
  assert.match(run(root, ['--nope']).stderr, /Unknown option/);
  const bare = realpathSync(mkdtempSync(join(tmpdir(), 'asc-bare-')));
  const r = run(bare, []);
  assert.equal(r.exitCode, 1);
});
