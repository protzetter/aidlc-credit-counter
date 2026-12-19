// Progress of an intent, read from the stage list of its `aidlc-state.md` (FR3). Reads one file; no
// other access. Stage lines look like `- [x] reverse-engineering — EXECUTE`.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { intentsDir } from './project.mjs';

// The three bootstrap stages are not part of the progress (they are always done first).
const BOOTSTRAP = new Set(['workspace-scaffold', 'workspace-detection', 'state-init']);
const CURRENT_LABEL = { '-': 'in progress', '?': 'awaiting approval', R: 'revising' };
const LINE = /^\s*-\s*\[([ x\-?RS])\]\s+(\S+)\s*[\u2014\u2013-]+\s*(EXECUTE|SKIP)\b/i;

/**
 * Planned stages of a state file with their state, the counts and the current stage.
 * `[x]` and `[S]` are done; `[-]`, `[?]`, `[R]` are current; `[ ]` is planned. SKIP stages and the
 * bootstrap stages are left out.
 * @param {string} text
 * @returns {{available:false}|{available:true, planned:{stage:string,state:string}[], done:number,
 *   total:number, percent:number, current:{stage:string,state:string,label:string}|null, complete:boolean}}
 */
export function parseStatePlan(text) {
  const planned = [];
  const seen = new Set();
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const m = LINE.exec(line);
    if (!m) continue;
    const [, box, stage, action] = m;
    if (action.toUpperCase() !== 'EXECUTE' || BOOTSTRAP.has(stage) || seen.has(stage)) continue;
    seen.add(stage);
    const state = box === 'x' || box === 'S' ? 'done' : box === ' ' ? 'planned' : 'current';
    planned.push(state === 'current' ? { stage, state, label: CURRENT_LABEL[box] } : { stage, state });
  }
  if (planned.length === 0) return { available: false };
  const done = planned.filter((p) => p.state === 'done').length;
  const total = planned.length;
  const cur = planned.find((p) => p.state === 'current');
  return {
    available: true,
    planned: planned.map(({ stage, state }) => ({ stage, state })),
    done,
    total,
    percent: Math.round((done / total) * 100),
    current: cur ? { stage: cur.stage, state: cur.state, label: cur.label } : null,
    complete: done === total,
  };
}

/** Progress of one intent from its state file; `{available:false}` when the file is missing or unreadable. */
export function readIntentProgress(root, space, intent) {
  try {
    return parseStatePlan(readFileSync(join(intentsDir(root, space), intent, 'aidlc-state.md'), 'utf8'));
  } catch {
    return { available: false };
  }
}
