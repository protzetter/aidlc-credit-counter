import { useEffect, useRef } from 'react';
import ProgressBar from './ProgressBar.jsx';
import { Chips, StepDots } from './IntentCard.jsx';
import { ESTIMATE_NOTE } from './Header.jsx';
import { STAGE_MARK_LEGEND, fmt2, fmt3, formatUtc, intentLabel, stageMarkTitle, stageMarks, stateLabel, timelineBars } from './model.js';

function Timeline({ windows }) {
  const t = timelineBars(windows);
  if (t.rows.length === 0) return <p className="muted">No stage windows in the audit.</p>;
  return (
    <div className="timeline" data-testid="timeline">
      <div className="timeline__axis" aria-hidden="true">
        <span>{formatUtc(t.start)}</span>
        <span>{formatUtc(t.end)}</span>
      </div>
      <ul className="timeline__rows">
        {t.rows.map((r) => (
          <li key={r.stage} className="timeline__row" data-testid={`timeline-${r.stage}`}>
            <span className="timeline__label">{r.stage}</span>
            <span className="timeline__track" aria-hidden="true">
              {r.bars.map((b, i) => (
                <span key={i} className="timeline__bar" style={{ left: `${b.left}%`, width: `${b.width}%` }} title={`${r.stage}: ${formatUtc(b.start)} to ${formatUtc(b.end)}, ${fmt2(b.hours)} hours`} />
              ))}
            </span>
            <span className="timeline__hours num">{fmt2(r.hours)} hours</span>
            <span className="sr-only">
              {r.bars.map((b) => `${formatUtc(b.start)} to ${formatUtc(b.end)}`).join('; ')}
            </span>
          </li>
        ))}
      </ul>
      <details className="windows" data-testid="windows">
        <summary data-testid="windows-toggle">Show every stage window as a table, with start and end times</summary>
        <div className="tablewrap">
          <table>
            <caption>Stage windows (UTC)</caption>
            <thead>
              <tr>
                <th scope="col">Stage</th>
                <th scope="col">Start</th>
                <th scope="col">End</th>
                <th scope="col" className="num">
                  Hours
                </th>
              </tr>
            </thead>
            <tbody>
              {t.rows.flatMap((r) =>
                r.bars.map((b, i) => (
                  <tr key={`${r.stage}-${i}`}>
                    <th scope="row">{r.stage}</th>
                    <td>{formatUtc(b.start)}</td>
                    <td>{formatUtc(b.end)}</td>
                    <td className="num">{fmt2(b.hours)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function BackButton({ onBack, testId }) {
  return (
    <button type="button" className="btn btn--back" onClick={onBack} data-testid={testId}>
      <span aria-hidden="true" className="arrow arrow--left" />
      All intents
    </button>
  );
}

export default function IntentDetail({ intent, onBack, onExplain, canExplain = true }) {
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [intent.intent]);
  const label = intentLabel(intent.intent);
  const p = intent.progress;
  const curLabel = p && p.available && p.current ? p.current.label : undefined;
  return (
    <section className="detail" aria-labelledby="detail-title" data-testid="detail">
      <BackButton onBack={onBack} testId="back" />
      <div className="detail__head">
        <h2 id="detail-title" tabIndex={-1} ref={heading}>
          {label}
        </h2>
        <p className="slug">{intent.intent}</p>
        <Chips intent={intent} labelled />
      </div>
      <div className="detail__progress">
        <ProgressBar progress={p} name={label} testId="detail-progress" />
        <StepDots progress={p} />
      </div>
      <dl className="tiles">
        {[
          ['Kiro credits', fmt3(intent.credits), ''],
          ['Actual hours', fmt2(intent.actual), 'hours'],
          ['Manual hours', fmt2(intent.manual), 'hours'],
          ['Estimated saved hours', fmt2(intent.saved), 'hours'],
          ['Adjusted manual hours', fmt2(intent.adjManual), 'hours'],
          ['Estimated adjusted saved hours', fmt2(intent.adjSaved), 'hours'],
          ['COCOMO hours', fmt2(intent.cocomo), 'hours'],
        ].map(([k, v, u]) => (
          <div key={k} className="tile">
            <dt>{k}</dt>
            <dd className="num">
              {v}
              {u && v !== 'n/a' ? ` ${u}` : ''}
            </dd>
          </div>
        ))}
      </dl>
      <p className="estimate-note" data-testid="detail-estimate-note">
        {ESTIMATE_NOTE}
      </p>
      <h3>Stages</h3>
      <p className="small muted" data-testid="stage-definitions">
        Actual hours is the time the stage ran. Manual hours is the estimate for doing it by hand. Estimated saved hours is manual hours minus actual hours. Adjusted manual hours is manual hours times the stage multiplier. COCOMO hours is an independent benchmark from lines written.
        {canExplain ? (
          <>
            {' '}
            <button type="button" className="linkbtn" onClick={onExplain} data-testid="explain-link">
              How the hours are worked out
            </button>
          </>
        ) : null}
      </p>
      <div className="tablewrap tablewrap--stages" role="region" aria-label="Stage figures" tabIndex={0}>
        <table data-testid="stage-table">
          <caption className="sr-only">Figures per stage of {label}</caption>
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">State</th>
              <th scope="col" className="num">Credits</th>
              <th scope="col" className="num">Actual hours</th>
              <th scope="col" className="num">Manual hours</th>
              <th scope="col" className="num">Estimated saved hours</th>
              <th scope="col" className="num">Adjusted manual hours</th>
              <th scope="col" className="num">COCOMO hours</th>
              <th scope="col">Marks</th>
            </tr>
          </thead>
          <tbody>
            {intent.stages.map((s) => (
              <tr key={s.stage} data-testid={`stage-${s.stage}`}>
                <th scope="row">{s.stage}</th>
                <td>
                  <span className={`state state--${s.state}`}>{stateLabel(s.state, s.state === 'current' ? curLabel : undefined)}</span>
                </td>
                <td className="num">{fmt3(s.credits)}</td>
                <td className="num">{fmt2(s.actual)}</td>
                <td className="num">{fmt2(s.manual)}</td>
                <td className={`num${s.saved < 0 ? ' neg' : ''}`}>{fmt2(s.saved)}</td>
                <td className="num">{fmt2(s.adjManual)}</td>
                <td className="num">{fmt2(s.cocomo)}</td>
                <td>
                  {stageMarks(s).map((m) => (
                    <span key={m} className="mark" title={stageMarkTitle(m, s.multiplier)}>
                      {m}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted" data-testid="mark-legend">
        Marks:{' '}
        {STAGE_MARK_LEGEND.map((m, i) => (
          <span key={m.mark}>
            {i > 0 ? ' ' : ''}
            <span className="mark">{m.mark}</span> {m.text}.
          </span>
        ))}
      </p>
      <h3>Timeline</h3>
      <Timeline windows={intent.windows} />
      <BackButton onBack={onBack} testId="back-bottom" />
    </section>
  );
}
