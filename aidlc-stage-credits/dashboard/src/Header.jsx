import { fmtCredits, fmtHours, fmtMoney, fmtPico, fmtTokens, formatUtc, formatNumber, partialLabel, themeToggleLabel } from './model.js';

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

// "2026-12-28 10:24 UTC": the date and the time stay whole, so a break falls between them.
function SnapshotTime({ text }) {
  const at = text.indexOf(' ');
  if (at < 0) return text;
  return (
    <>
      <span className="nowrap">{text.slice(0, at)}</span> <span className="nowrap">{text.slice(at + 1)}</span>
    </>
  );
}
const count = (n, word) => `${formatNumber(n, 0)} ${word}${n === 1 ? '' : 's'}`;

export default function Header({ data, theme, onToggleTheme }) {
  const t = data.totals;
  const tools = data.tools ?? { kiro: true, claude: false };
  const m = data.money ?? { currency: 'USD', hourlyRate: null, creditCost: 0.02, creditCostIsDefault: true, saved: null, creditsCost: t.credits * 0.02 };
  const adjusted = Math.abs(t.adjSaved - t.saved) > 0.005;
  const totalDollars = typeof m.totalDollars === 'number' ? m.totalDollars : m.creditsCost;
  const read = [
    tools.kiro && typeof t.sessions === 'number' ? count(t.sessions, 'Kiro session') : null,
    tools.kiro && typeof t.creditRecords === 'number' ? count(t.creditRecords, 'credit record') : null,
    tools.claude && typeof t.claudeRecordCount === 'number' ? count(t.claudeRecordCount, 'Claude Code record') : null,
  ].filter(Boolean);
  const costParts = [
    tools.kiro ? `${fmtCredits(t.credits)} Kiro credits at ${fmtMoney(m.creditCost, m.currency, 3)} each${m.creditCostIsDefault && !tools.claude ? ' (Kiro Power plan: $200 for 10,000 credits)' : ''}` : null,
    tools.claude ? `Claude Code ${fmtPico(t.claudePico)} dollars${t.partial ? `, ${partialLabel(t)}` : ''}` : null,
  ].filter(Boolean);
  return (
    <header className="masthead">
      <a className="skip" href="#main" data-testid="skip-link">
        Skip to the intents
      </a>
      <div className="masthead__bar">
        <div className="masthead__title">
          <h1>AI-DLC Project Dashboard</h1>
        </div>
        <button type="button" className="btn btn--theme" onClick={onToggleTheme} data-testid="theme-toggle">
          {themeToggleLabel(theme)}
        </button>
      </div>
      {data.description ? (
        <p className="masthead__description" data-testid="project-description">
          {data.description}
        </p>
      ) : null}
      <dl className="stats">
        <Stat
          id="saved"
          label="Estimated hours saved"
          value={fmtHours(t.saved)}
          unit="hours"
          tone={t.saved < 0 ? 'negative' : 'accent'}
          note={adjusted ? `${fmtHours(t.adjSaved)} hours adjusted` : `about ${fmtHours(t.manual)} hours by hand, ${fmtHours(t.actual)} hours actual`}
        />
        <Stat
          id="money"
          label="Value of hours saved"
          value={m.saved === null ? 'not set' : fmtMoney(m.saved, m.currency)}
          tone={m.saved === null ? undefined : m.saved < 0 ? 'negative' : 'accent'}
          note={
            m.saved === null
              ? 'add "money": {"hourly_rate": 100} to the rates file'
              : `${fmtHours(t.saved)} hours at ${fmtMoney(m.hourlyRate, m.currency)} an hour, ${fmtMoney(m.saved - totalDollars, m.currency)} after the estimated cost`
          }
        />
        <Stat
          id="credit-cost"
          label="Estimated cost"
          value={fmtPico(t.totalPico)}
          unit={t.partial ? 'dollars (est.), partial' : 'dollars (est.)'}
          note={costParts.join(' plus ')}
        />
        {tools.kiro ? <Stat id="credits" label="Kiro credits" value={fmtCredits(t.credits)} note={t.outside > 0 ? `${fmtCredits(t.outside)} not attributed to a stage` : null} /> : null}
        {tools.claude ? (
          <Stat
            id="tokens"
            label="Claude Code tokens"
            value={fmtTokens(t.tokens)}
            note={[t.cacheReadShare != null ? `without ${fmtTokens(t.cacheReadTokens)} cache reads (${t.cacheReadShare}% of all tokens, re-read context)` : null, t.partial ? partialLabel(t) : null].filter(Boolean).join('; ') || null}
          />
        ) : null}
        <Stat id="intents" label="Intents" value={String(t.intents)} note={read.length > 0 ? `read from ${read.join(' and ')}` : null} />
        <Stat id="snapshot" label="Data as of" value={data.snapshot ? <SnapshotTime text={formatUtc(data.snapshot)} /> : 'n/a'} note="newest audit time" />
      </dl>
      <p className="estimate-note" data-testid="estimate-note">
        {ESTIMATE_NOTE}
      </p>
    </header>
  );
}
