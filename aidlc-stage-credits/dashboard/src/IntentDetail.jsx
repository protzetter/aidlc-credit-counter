import { useEffect, useRef, useState } from 'react';
import ProgressBar from './ProgressBar.jsx';
import { Chips, StepDots } from './IntentCard.jsx';
import { ESTIMATE_NOTE } from './Header.jsx';
import { STAGE_MARK_LEGEND, claudeDollarsText, fmt2, fmt3, fmtPico, fmtTokens, formatUtc, intentLabel, partialLabel, stageMarkTitle, stageMarks, stateLabel, timelineBars, totalDollarsText } from './model.js';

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

/** A titled group of figure tiles: label, number (with its unit) and an optional note in words. */
function TileGroup({ title, tiles, columns }) {
  return (
    <section className="tile-group" aria-label={title}>
      <h3 className="tile-group__title">{title}</h3>
      <dl className={`tiles${columns ? ` tiles--${columns}` : ''}`}>
        {tiles.map(([k, v, unit, note]) => (
          <div key={k} className="tile">
            <dt>{k}</dt>
            <dd className="num">
              {v}
              {unit && v !== 'n/a' ? <span className="tile__unit"> {unit}</span> : null}
            </dd>
            {note ? <dd className="tile__note">{note}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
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

export default function IntentDetail({ intent, onBack, onExplain, canExplain = true, tools = { kiro: true, claude: false } }) {
  const heading = useRef(null);
  const [openModels, setOpenModels] = useState(() => new Set());
  const toggleModels = (stage) =>
    setOpenModels((prev) => {
      const next = new Set(prev);
      if (next.has(stage)) next.delete(stage);
      else next.add(stage);
      return next;
    });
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
      <TileGroup
        title="Cost"
        tiles={[
          ...(tools.kiro ? [['Kiro credits', fmt3(intent.credits)]] : []),
          ...(tools.claude
            ? [
                ['Claude Code tokens', fmtTokens(intent.tokens), '', 'without cache reads'],
                ['Claude Code cache reads', fmtTokens(intent.cacheReadTokens), '', 'context re-read from the prompt cache, included in the dollars'],
                ['Claude Code dollars (est.)', claudeDollarsText(intent)],
              ]
            : []),
          ['Total dollars (est.)', totalDollarsText(intent)],
        ]}
      />
      <TileGroup
        title="Hours"
        columns="six"
        tiles={[
          ['Actual hours', fmt2(intent.actual), 'hours'],
          ['Manual hours', fmt2(intent.manual), 'hours'],
          ['Estimated saved hours', fmt2(intent.saved), 'hours'],
          ['Adjusted manual hours', fmt2(intent.adjManual), 'hours'],
          ['Estimated adjusted saved hours', fmt2(intent.adjSaved), 'hours'],
          ['COCOMO hours', fmt2(intent.cocomo), 'hours'],
        ]}
      />
      <p className="estimate-note" data-testid="detail-estimate-note">
        {ESTIMATE_NOTE}
      </p>
      <h3>Stages</h3>
      <p className="small muted" data-testid="stage-definitions">
        Actual hours is the time the stage ran. Manual hours is the estimate for doing it by hand. Estimated saved hours is manual hours minus actual hours. Adjusted manual hours is manual hours times the stage multiplier. COCOMO hours is an independent benchmark from lines written.
        {tools.claude ? ' Claude Code dollars are an estimate from the tokens and the model prices; n/a means Claude Code has no record in that stage, and partial means some records have no price or a missing count.' : ''}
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
              {tools.kiro ? <th scope="col" className="num">Kiro credits</th> : null}
              {tools.claude ? (
                <>
                  <th scope="col" className="num">Claude Code tokens</th>
                  <th scope="col" className="num">Claude Code cache reads</th>
                  <th scope="col" className="num">Claude Code dollars (est.)</th>
                </>
              ) : null}
              <th scope="col" className="num">Total dollars (est.)</th>
              <th scope="col" className="num">Actual hours</th>
              <th scope="col" className="num">Manual hours</th>
              <th scope="col" className="num">Estimated saved hours</th>
              <th scope="col" className="num">Adjusted manual hours</th>
              <th scope="col" className="num">COCOMO hours</th>
              <th scope="col">Marks</th>
            </tr>
          </thead>
          <tbody>
            {intent.stages.flatMap((s) => {
              const models = Array.isArray(s.models) ? s.models : [];
              const shown = openModels.has(s.stage);
              const rowId = `models-${intent.intent}-${s.stage}`;
              const rows = [
                <tr key={s.stage} data-testid={`stage-${s.stage}`}>
                  <th scope="row">{s.stage}</th>
                  <td>
                    <span className={`state state--${s.state}`}>{stateLabel(s.state, s.state === 'current' ? curLabel : undefined)}</span>
                  </td>
                  {tools.kiro ? <td className="num">{fmt3(s.credits)}</td> : null}
                  {tools.claude ? (
                    <>
                      <td className="num">{fmtTokens(s.tokens)}</td>
                      <td className="num">{fmtTokens(s.cacheReadTokens)}</td>
                      <td className="num" data-testid={`claude-dollars-${s.stage}`}>
                        {claudeDollarsText(s)}
                        {models.length > 0 ? (
                          <>
                            {' '}
                            <button
                              type="button"
                              className="linkbtn"
                              aria-expanded={shown}
                              aria-controls={rowId}
                              onClick={() => toggleModels(s.stage)}
                              data-testid={`models-toggle-${s.stage}`}
                            >
                              {shown ? 'Hide models' : `Show models (${models.length})`}
                            </button>
                          </>
                        ) : null}
                      </td>
                    </>
                  ) : null}
                  <td className="num">{totalDollarsText(s)}</td>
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
                </tr>,
              ];
              if (tools.claude && models.length > 0 && shown) {
                rows.push(
                  <tr key={`${s.stage}-models`} id={rowId} className="models-row" data-testid={`models-${s.stage}`}>
                    <td colSpan={13}>
                      <table className="models">
                        <caption>Claude Code models in {s.stage}</caption>
                        <thead>
                          <tr>
                            <th scope="col">Model</th>
                            <th scope="col" className="num">Records</th>
                            <th scope="col" className="num">Tokens</th>
                            <th scope="col" className="num">Cache reads</th>
                            <th scope="col" className="num">Dollars (est.)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {models.map((m) => (
                            <tr key={m.model}>
                              <th scope="row">{m.model}</th>
                              <td className="num">{fmtTokens(m.records)}</td>
                              <td className="num">{fmtTokens(m.tokens)}</td>
                              <td className="num">{fmtTokens(m.cacheRead)}</td>
                              <td className="num">{m.unpriced >= m.records ? 'no price' : `${fmtPico(m.pico)}${m.unpriced > 0 || m.incomplete > 0 ? ` ${partialLabel(m)}` : ''}`}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>,
                );
              }
              return rows;
            })}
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
