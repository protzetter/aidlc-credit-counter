import IntentCard from './IntentCard.jsx';
import { SORT_OPTIONS, STATE_FILTERS, applyControls, attentionCounts, formatNumber } from './model.js';

export const LEGEND = 'Credits are what Kiro charged for the work, tokens are what Claude Code used, and dollars are an estimate of the cost of both. Hours are estimates of the time saved compared with doing the same work by hand.';

/** The attention strip: how many intents are in each state. Each count is a filter button. */
function AttentionStrip({ counts, state, onState }) {
  return (
    <div className="strip" role="group" aria-label="Show intents by state" data-testid="attention-strip">
      {STATE_FILTERS.map((f) => {
        const n = counts[f.id];
        const active = state === f.id;
        return (
          <button
            key={f.id}
            type="button"
            className={`strip__btn${active ? ' is-active' : ''}${n > 0 && (f.id === 'progress' || f.id === 'negative') ? ` strip__btn--${f.id}` : ''}`}
            aria-pressed={active}
            onClick={() => onState(active ? 'all' : f.id)}
            data-testid={`filter-${f.id}`}
          >
            <strong className="num">{formatNumber(n, 0)}</strong> {f.id === 'all' ? (n === 1 ? 'intent' : 'intents') : f.word}
          </button>
        );
      })}
    </div>
  );
}

export default function IntentList({ intents, onOpen, controls, onControls, notice, tools = { kiro: true, claude: false } }) {
  const counts = attentionCounts(intents);
  const shown = applyControls(intents, controls);
  const set = (patch) => onControls({ ...controls, ...patch });
  return (
    <section aria-labelledby="intents-title" className="intents">
      <div className="intents__head">
        <h2 id="intents-title">Intents</h2>
        <p className="muted" data-testid="intent-count" aria-live="polite">
          {shown.length === intents.length ? `${intents.length} intents` : `${shown.length} of ${intents.length} intents`}
        </p>
      </div>
      {notice ? (
        <p className="notice" role="status" data-testid="route-notice">
          {notice}
        </p>
      ) : null}
      <p className="legend" data-testid="legend">
        {LEGEND}
      </p>
      <AttentionStrip counts={counts} state={controls.state} onState={(state) => set({ state })} />
      <div className="toolbar" role="group" aria-label="Find and order the intents">
        <label className="field field--search">
          <span>Find an intent</span>
          <input type="search" value={controls.query} onChange={(e) => set({ query: e.target.value })} placeholder="Search" data-testid="filter-input" autoComplete="off" />
        </label>
        <label className="field field--sort">
          <span>Order</span>
          <select value={controls.sort} onChange={(e) => set({ sort: e.target.value })} data-testid="sort-select">
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="empty" data-testid="empty">
          {intents.length === 0 ? 'No intents in this report.' : 'No intent matches. Clear the search or choose another state.'}
        </p>
      ) : (
        <ul className="grid">
          {shown.map((i) => (
            <li key={i.intent}>
              <IntentCard intent={i} onOpen={onOpen} tools={tools} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
