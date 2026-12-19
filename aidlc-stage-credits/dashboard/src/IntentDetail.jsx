import { useEffect, useRef } from 'react';
import ProgressBar from './ProgressBar.jsx';
import { Chips, StepDots } from './IntentCard.jsx';
import { fmt1, fmt2, fmt3, formatUtc, intentLabel, stageMarks, stateLabel, timelineBars } from './model.js';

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
          <li key={r.stage} className="timeline__row">
            <span className="timeline__label">{r.stage}</span>
            <span className="timeline__track" aria-hidden="true">
              {r.bars.map((b, i) => (
                <span key={i} className="timeline__bar" style={{ left: `${b.left}%`, width: `${b.width}%` }} title={`${r.stage}: ${formatUtc(b.start)} to ${formatUtc(b.end)}, ${fmt2(b.hours)} h`} />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <details className="windows">
        <summary data-testid="windows-toggle">Stage windows as a table</summary>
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

export default function IntentDetail({ intent, onBack, onExplain }) {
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
      <button type="button" className="btn btn--back" onClick={onBack} data-testid="back">
        <span aria-hidden="true" className="arrow arrow--left" />
        All intents
      </button>
      <div className="detail__head">
        <h2 id="detail-title" tabIndex={-1} ref={heading}>
          {label}
        </h2>
        <p className="slug">{intent.intent}</p>
        <Chips intent={intent} />
      </div>
      <div className="detail__progress">
        <ProgressBar progress={p} name={label} testId="detail-progress" />
        <StepDots progress={p} />
      </div>
      <dl className="tiles">
        {[
          ['Credits', fmt3(intent.credits), ''],
          ['Actual', fmt2(intent.actual), 'h'],
          ['Manual estimate', fmt2(intent.manual), 'h'],
          ['Hours saved', fmt2(intent.saved), 'h'],
          ['Adjusted manual', fmt2(intent.adjManual), 'h'],
          ['Adjusted saved', fmt2(intent.adjSaved), 'h'],
          ['COCOMO reference', fmt2(intent.cocomo), 'h'],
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
      <h3>Stages</h3>
      <p className="small muted">
        What do the hours columns mean?{' '}
        <button type="button" className="linkbtn" onClick={onExplain} data-testid="explain-link">
          How the hours are worked out
        </button>
      </p>
      <div className="tablewrap" role="region" aria-label="Stage figures" tabIndex={0}>
        <table data-testid="stage-table">
          <caption className="sr-only">Figures per stage of {label}</caption>
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">State</th>
              <th scope="col" className="num">Credits</th>
              <th scope="col" className="num">Actual h</th>
              <th scope="col" className="num">Manual h</th>
              <th scope="col" className="num">Saved h</th>
              <th scope="col" className="num">Adjusted h</th>
              <th scope="col" className="num">COCOMO h</th>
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
                    <span key={m} className="mark" title={m === 'limited' ? `multiplier limited to the 0.25 to 4.0 range (${fmt2(s.multiplier)})` : 'no hours rate for this stage'}>
                      {m}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Timeline</h3>
      <Timeline windows={intent.windows} />
    </section>
  );
}
