// Complexity of an intent, measured from its own AI-DLC record. Pure logic, no file access.

/** Stages that every intent runs; they do not count towards complexity. */
export const BOOTSTRAP_STAGES = ['workspace-scaffold', 'workspace-detection', 'state-init'];

/** Largest point count of the `small` level and of the `medium` level; more than `medium_max` is `large`. */
export const DEFAULT_LIMITS = { small_max: 20, medium_max: 45 };

/**
 * Complexity points: distinct stages with a window (bootstrap stages excluded) plus the number of
 * requirement IDs.
 * @param {{stage:string}[]} windows from `parseStageWindows`
 * @param {number} idCount
 */
export function complexityPoints(windows, idCount) {
  const stages = new Set();
  for (const w of windows) if (!BOOTSTRAP_STAGES.includes(w.stage)) stages.add(w.stage);
  return stages.size + idCount;
}

/** Level for a point count: 'small' up to small_max, 'medium' up to medium_max, else 'large'. */
export function levelFor(points, limits = DEFAULT_LIMITS) {
  if (points <= limits.small_max) return 'small';
  if (points <= limits.medium_max) return 'medium';
  return 'large';
}
