import ProgressBar from './ProgressBar.jsx';
import { fmt1, fmt3, intentLabel, stateLabel } from './model.js';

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

export function Chips({ intent }) {
  return (
    <p className="chips">
      <span className="chip">{intent.scope}</span>
      <span className="chip chip--quiet">{intent.level ?? 'no complexity'}</span>
    </p>
  );
}

export default function IntentCard({ intent, onOpen }) {
  const label = intentLabel(intent.intent);
  const p = intent.progress;
  const cur = p && p.available ? p.current : null;
  return (
    <article className="card" data-testid={`card-${intent.intent}`}>
      <div className="card__top">
        <h3 className="card__title">
          <button type="button" className="card__open" onClick={() => onOpen(intent.intent)} data-testid={`open-${intent.intent}`}>
            {label}
          </button>
        </h3>
        <p className="slug">{intent.intent}</p>
        <Chips intent={intent} />
      </div>
      <ProgressBar progress={p} name={label} testId={`progress-${intent.intent}`} />
      <StepDots progress={p} />
      <p className="current" data-testid={`current-${intent.intent}`}>
        {cur ? (
          <>
            <span className="state state--current">{stateLabel('current', cur.label)}</span> <span className="stagename">{cur.stage}</span>
          </>
        ) : p && p.available && p.complete ? (
          <span className="state state--done">all stages done</span>
        ) : (
          <span className="muted">no stage running</span>
        )}
      </p>
      <dl className="figs">
        <div>
          <dt>Credits</dt>
          <dd className="num">{fmt3(intent.credits)}</dd>
        </div>
        <div>
          <dt>Hours saved</dt>
          <dd className={`num${intent.saved < 0 ? ' neg' : ''}`}>{fmt1(intent.saved)} h</dd>
        </div>
      </dl>
      <p className="small muted num">
        manual {fmt1(intent.manual)} h, actual {fmt1(intent.actual)} h
      </p>
    </article>
  );
}
