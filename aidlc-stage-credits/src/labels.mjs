// The visible words of every hours figure, written once. Every report, chart, table, note and page
// takes its label and unit word from here, so no surface can say `h` or `adj` for hours again.
// Field names of the export file (`elapsed_hours`, `cocomo_hours`) are a file format and are not here.

/** The words printed for each figure. */
export const LABELS = Object.freeze({
  manual: 'manual hours',
  actual: 'actual hours',
  saved: 'saved hours',
  adjManual: 'adjusted manual hours',
  adjSaved: 'adjusted saved hours',
  cocomo: 'COCOMO hours',
  elapsed: 'elapsed hours',
  linesPerHour: 'lines per hour',
  hours: 'hours',
  // Usage figures: each names its tool (BR5.2). Dollar figures are estimates.
  kiroCredits: 'Kiro credits',
  claudeTokens: 'Claude Code tokens',
  claudeDollars: 'Claude Code dollars (est.)',
  totalDollars: 'total dollars (est.)',
  partial: 'partial',
  noPrice: 'no price',
});

/** A number of hours with its unit word and two decimals: `12.00 hours`. */
export function hoursText(n) {
  return `${n.toFixed(2)} ${LABELS.hours}`;
}
