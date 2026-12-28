import { fmtCredits, fmtHours, formatUtc, formatNumber, themeToggleLabel } from './model.js';

export const ESTIMATE_NOTE = 'Estimates, not measurements. This is a personal research project, not an official Kiro or AI-DLC product.';

function Stat({ id, label, value, unit, note, tone }) {
  return (
    <div className={`stat${tone ? ` stat--${tone}` : ''}`} data-testid={`stat-${id}`}>
      <dt>{label}</dt>
      <dd>
        <span className="stat__value">{value}</span>
        {unit ? <span className="stat__unit"> {unit}</span> : null}
      </dd>
      {note ? <dd className="stat__note">{note}</dd> : null}
    </div>
  );
}

const count = (n, word) => `${formatNumber(n, 0)} ${word}${n === 1 ? '' : 's'}`;

export default function Header({ data, theme, onToggleTheme }) {
  const t = data.totals;
  const adjusted = Math.abs(t.adjSaved - t.saved) > 0.005;
  const read = [typeof t.sessions === 'number' ? count(t.sessions, 'Kiro session') : null, typeof t.creditRecords === 'number' ? count(t.creditRecords, 'credit record') : null].filter(Boolean);
  return (
    <header className="masthead">
      <a className="skip" href="#main" data-testid="skip-link">
        Skip to the intents
      </a>
      <div className="masthead__bar">
        <div className="masthead__title">
          <p className="eyebrow">AI-DLC</p>
          <h1>Stage credits</h1>
        </div>
        <button type="button" className="btn btn--theme" onClick={onToggleTheme} data-testid="theme-toggle">
          {themeToggleLabel(theme)}
        </button>
      </div>
      <dl className="stats">
        <Stat id="credits" label="Kiro credits" value={fmtCredits(t.credits)} note={t.outside > 0 ? `${fmtCredits(t.outside)} not attributed to a stage` : null} />
        <Stat
          id="saved"
          label="Estimated hours saved"
          value={fmtHours(t.saved)}
          unit="hours"
          tone={t.saved < 0 ? 'negative' : 'accent'}
          note={adjusted ? `${fmtHours(t.adjSaved)} hours adjusted` : `about ${fmtHours(t.manual)} hours by hand, ${fmtHours(t.actual)} hours actual`}
        />
        <Stat id="intents" label="Intents" value={String(t.intents)} note={read.length > 0 ? `read from ${read.join(' and ')}` : null} />
        <Stat id="snapshot" label="Data as of" value={data.snapshot ? formatUtc(data.snapshot) : 'n/a'} note="newest audit time" />
      </dl>
      <p className="estimate-note" data-testid="estimate-note">
        {ESTIMATE_NOTE}
      </p>
    </header>
  );
}
