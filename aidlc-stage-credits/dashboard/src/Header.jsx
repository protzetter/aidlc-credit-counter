import { fmt1, fmt2, formatUtc } from './model.js';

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

export default function Header({ data }) {
  const t = data.totals;
  const adjusted = Math.abs(t.adjSaved - t.saved) > 0.005;
  return (
    <header className="masthead">
      <a className="skip" href="#main" data-testid="skip-link">
        Skip to the intents
      </a>
      <div className="masthead__title">
        <p className="eyebrow">AI-DLC</p>
        <h1>Stage credits</h1>
      </div>
      <dl className="stats">
        <Stat id="credits" label="Credits used" value={t.credits.toFixed(3)} note={t.outside > 0 ? `${t.outside.toFixed(3)} outside any stage` : null} />
        <Stat
          id="saved"
          label="Estimated hours saved"
          value={fmt1(t.saved)}
          unit="h"
          tone={t.saved < 0 ? 'negative' : 'accent'}
          note={adjusted ? `${fmt1(t.adjSaved)} h adjusted` : `manual ${fmt1(t.manual)} h, actual ${fmt1(t.actual)} h`}
        />
        <Stat id="intents" label="Intents" value={String(t.intents)} />
        <Stat id="snapshot" label="Data as of" value={data.snapshot ? formatUtc(data.snapshot) : 'n/a'} note="newest audit time" />
      </dl>
      {data.headline ? (
        <p className="headline" data-testid="headline">
          {data.headline}
        </p>
      ) : null}
      <p className="muted small" data-testid="summary">
        {data.summary}
        {t.cocomo !== null ? `   cocomo reference ${fmt2(t.cocomo)} h` : ''}
      </p>
    </header>
  );
}
