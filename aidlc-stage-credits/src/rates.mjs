// Manual-hours rates: built-in defaults, the rates file, and the per-stage fallback chain.
// Hours only: no names, no credits (NFR5). Reading a file is the only file access here.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Name of the scope used for an intent without a scope, and as the last fallback. */
export const DEFAULT_SCOPE = 'default';

/** Project rates file, relative to the project root. */
export const PROJECT_RATES_FILE = join('aidlc', 'stage-credits-rates.json');

// Appendix A of the requirements: stage, then hours for express, poc, refactor, default.
const TABLE = [
  ['workspace-scaffold', 0, 0, 0, 0],
  ['workspace-detection', 0, 0, 0, 0],
  ['state-init', 0, 0, 0, 0],
  ['intent-capture', 1, 1, 1, 2],
  ['market-research', 2, 1, 2, 4],
  ['feasibility', 2, 1, 2, 4],
  ['scope-definition', 1, 1, 2, 3],
  ['team-formation', 0.5, 0.5, 1, 1],
  ['rough-mockups', 2, 1, 2, 4],
  ['approval-handoff', 0.5, 0.5, 0.5, 1],
  ['reverse-engineering', 4, 2, 6, 6],
  ['practices-discovery', 2, 1, 2, 3],
  ['requirements-analysis', 4, 2, 4, 8],
  ['user-stories', 3, 1.5, 3, 6],
  ['refined-mockups', 4, 2, 4, 8],
  ['domain-design', 4, 2, 4, 8],
  ['units-generation', 2, 1, 2, 4],
  ['contract-design', 3, 1.5, 3, 6],
  ['delivery-planning', 2, 1, 2, 4],
  ['functional-design', 4, 2, 4, 8],
  ['nfr-requirements', 2, 1, 2, 4],
  ['nfr-design', 2, 1, 2, 4],
  ['infrastructure-design', 3, 1.5, 3, 6],
  ['code-generation', 16, 8, 16, 24],
  ['build-and-test', 6, 3, 6, 10],
  ['ci-pipeline', 4, 2, 4, 6],
  ['deployment-pipeline', 4, 2, 4, 6],
  ['environment-provisioning', 4, 2, 4, 8],
  ['deployment-execution', 2, 1, 2, 4],
  ['observability-setup', 4, 2, 4, 8],
  ['incident-response', 3, 1.5, 3, 6],
  ['performance-validation', 4, 2, 4, 8],
  ['feedback-optimization', 2, 1, 2, 4],
];

/** The stages of the AI-DLC stage graph, in order. */
export const STAGES = TABLE.map((r) => r[0]);

// Closing line of Appendix A: the scope default for a stage that is not listed.
const SCOPE_DEFAULTS = { express: 3, poc: 1.5, refactor: 3, default: 6 };
const SCOPE_COLUMN = { express: 1, poc: 2, refactor: 3, default: 4 };

function buildDefaults() {
  const out = {};
  for (const scope of Object.keys(SCOPE_COLUMN)) {
    const stages = {};
    for (const row of TABLE) stages[row[0]] = row[SCOPE_COLUMN[scope]];
    out[scope] = { default: SCOPE_DEFAULTS[scope], stages };
  }
  return out;
}

/** Built-in rates for the scopes poc, refactor, express and default. */
export const BUILT_IN_RATES = buildDefaults();

const isHours = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const isObject = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);

/**
 * Check rates text. Returns {rates} or {error} with the file, the scope and the stage named.
 * @returns {{rates:object}|{error:string}}
 */
export function parseRates(text, label) {
  let obj;
  try {
    obj = JSON.parse(String(text).replace(/^\uFEFF/, ''));
  } catch {
    return { error: `Rates file ${label} is not valid JSON.` };
  }
  if (!isObject(obj)) return { error: `Rates file ${label} must hold an object with one entry per scope.` };
  const rates = {};
  for (const scope of Object.keys(obj)) {
    const entry = obj[scope];
    if (!isObject(entry)) return { error: `Rates file ${label}: scope "${scope}" must be an object.` };
    for (const k of Object.keys(entry)) {
      if (k !== 'default' && k !== 'stages') return { error: `Rates file ${label}: scope "${scope}" has unknown field "${k}".` };
    }
    const clean = {};
    if (entry.default !== undefined) {
      if (!isHours(entry.default)) {
        return { error: `Rates file ${label}: scope "${scope}" default must be a number of zero or more.` };
      }
      clean.default = entry.default;
    }
    if (entry.stages !== undefined) {
      if (!isObject(entry.stages)) return { error: `Rates file ${label}: scope "${scope}" stages must be an object.` };
      clean.stages = {};
      for (const stage of Object.keys(entry.stages)) {
        if (!isHours(entry.stages[stage])) {
          return { error: `Rates file ${label}: scope "${scope}", stage "${stage}" must be a number of zero or more.` };
        }
        clean.stages[stage] = entry.stages[stage];
      }
    }
    rates[scope] = clean;
  }
  return { rates };
}

function readRatesFile(path, label) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return { error: `Rates file ${label} cannot be read.` };
  }
  return parseRates(text, label);
}

/**
 * The rates in effect: `ratesFile` (replaces everything), else the project file when it exists
 * (replaces the built-ins), else the built-ins.
 * @returns {{rates:object, source:string}|{error:string}}
 */
export function loadRates({ projectDir, ratesFile }) {
  if (ratesFile !== undefined) {
    const base = projectDir === undefined ? process.cwd() : projectDir;
    const r = readRatesFile(resolve(base, ratesFile), ratesFile);
    return r.error ? r : { rates: r.rates, source: ratesFile };
  }
  if (projectDir !== undefined) {
    const path = join(projectDir, PROJECT_RATES_FILE);
    let exists = true;
    try {
      readFileSync(path);
    } catch (err) {
      if (err && err.code === 'ENOENT') exists = false;
    }
    if (exists) {
      const r = readRatesFile(path, PROJECT_RATES_FILE);
      return r.error ? r : { rates: r.rates, source: PROJECT_RATES_FILE };
    }
  }
  return { rates: BUILT_IN_RATES, source: 'built-in' };
}

/**
 * Manual hours for a stage: scope stage value, scope default, `default` scope stage value,
 * `default` scope default, else 0 with noRate.
 * @returns {{hours:number, noRate:boolean}}
 */
export function resolveHours(rates, scope, stage) {
  for (const s of [scope, DEFAULT_SCOPE]) {
    const e = rates[s];
    if (!e) continue;
    if (e.stages && typeof e.stages[stage] === 'number') return { hours: e.stages[stage], noRate: false };
    if (typeof e.default === 'number') return { hours: e.default, noRate: false };
  }
  return { hours: 0, noRate: true };
}
