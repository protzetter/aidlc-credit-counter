import ProgressBar from './ProgressBar.jsx';
import { byHandLine, completeLabel, fmtCredits, fmtTokens, intentLabel, isInProgress, levelChip, partialLabel, savedFigure, scopeChip, stateLabel, totalDollarsText } from './model.js';

/** The row of small marks, one per planned stage. Decorative: the progress text says the same in words. */
export function StepDots({ progress }) {
  if (!progress || !progress.available) return null;
  return (
    <ol className="steps" aria-hidden="true">
      {progress.planned.map((p) => (
        <li key={p.stage} className={`step step--${p.state}`} title={`${p.stage}: ${stateLabel(p.state, p.state === 'current' ? progress.current?.label : undefined)}`} />
      ))}
    </ol>
  );
}

/** Scope and complexity chips. On a card only the values show (the label is read out and in the tooltip); the detail view shows the words too. */
export function Chips({ intent, labelled = false }) {
  const word = labelled ? '' : 'sr-only';
  return (
    <p className="chips">
      <span className="chip" title="Scope: the AI-DLC scope this intent ran with">
        <span className={word}>Scope: </span>
        {scopeChip(intent)}
      </span>
      <span className="chip chip--quiet" title="Complexity: how large the intent is, from its stages and requirements">
        <span className={word}>Complexity: </span>
        {levelChip(intent)}
      </span>
    </p>
  );
}

export default function IntentCard({ intent, onOpen, tools = { kiro: true, claude: false } }) {
  const label = intentLabel(intent.intent);
  const p = intent.progress;
  const cur = p && p.available ? p.current : null;
  const done = completeLabel(intent);
  const saved = savedFigure(intent);
  const byHand = byHandLine(intent);
  const classes = ['card', done ? 'card--complete' : '', isInProgress(intent) ? 'card--current' : ''].filter(Boolean).join(' ');
  return (
    <article className={classes} data-testid={`card-${intent.intent}`}>
      <div className="card__top">
        <h3 className="card__title">
          <button type="button" className="card__open" onClick={() => onOpen(intent.intent)} data-testid={`open-${intent.intent}`}>
            {label}
          </button>
        </h3>
        <p className="slug">{intent.intent}</p>
        <Chips intent={intent} />
      </div>
      {done ? (
        <p className="current card__status" data-testid={`current-${intent.intent}`}>
          <span className="state state--done" data-testid={`progress-${intent.intent}`}>
            {done}
          </span>
        </p>
      ) : (
        <div className="card__status">
          <ProgressBar progress={p} name={label} testId={`progress-${intent.intent}`} />
          <StepDots progress={p} />
          <p className="current" data-testid={`current-${intent.intent}`}>
            {cur ? (
              <>
                <span className="state state--current">{stateLabel('current', cur.label)}</span> <span className="stagename">{cur.stage}</span>
              </>
            ) : (
              <span className="muted">no stage running</span>
            )}
          </p>
        </div>
      )}
      <dl className="figs">
        {tools.kiro ? (
          <div>
            <dt>Kiro credits</dt>
            <dd className="num">{fmtCredits(intent.credits)}</dd>
          </div>
        ) : null}
        {tools.claude ? (
          <div>
            <dt>Claude Code tokens</dt>
            <dd className="num" data-testid={`tokens-${intent.intent}`}>
              {fmtTokens(intent.tokens)}
              {intent.cacheReadShare != null ? <span className="figs__note" data-testid={`cache-${intent.intent}`}> without {fmtTokens(intent.cacheReadTokens)} cache reads</span> : null}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>Estimated cost (dollars, est.)</dt>
          <dd className="num" data-testid={`cost-${intent.intent}`}>
            {totalDollarsText(intent)}
          </dd>
          {intent.partial ? <dd className="figs__sub">{partialLabel(intent)}</dd> : null}
        </div>
        <div>
          <dt>Estimated hours saved</dt>
          <dd className={`num${intent.saved < 0 ? ' neg' : ''}`}>
            {saved.text}
            {saved.note ? <span className="figs__note"> {saved.note}</span> : null}
          </dd>
          {byHand ? <dd className="figs__sub num">{byHand}</dd> : null}
        </div>
      </dl>
    </article>
  );
}
